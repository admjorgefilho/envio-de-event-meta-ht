// Importa os módulos necessários
const express = require('express');
const crypto = require('crypto');
const axios = require('axios');

// --- Configurações ---
const app = express();
const PORT = process.env.PORT || 3000;

// Credenciais da API da Meta (use variáveis de ambiente em produção)
const META_PIXEL_ID = '746893211375195';
const META_ACCESS_TOKEN = 'EAFfBY9gnEAQBPPGepqcRWXBfIJSqRjqr3XZC6QFcwLHmZCuSyK48vzd3g5ZCIBqPNClxtJ9Pj6aD4iwM6EjKnZBNgug8MIwlXhkYDBsFPf0NQn6z9wESULOhav3GbTcKd4pXtrKIwKd9Xit6XGdpqOGNMKDZAmEr0XvEwH20Ty0PZCIjoDQfLmiGHBec4upJwn1AZDZD';
const META_API_VERSION = 'v20.0';

// URL da API de Conversões da Meta
const META_API_URL = `https://graph.facebook.com/${META_API_VERSION}/${META_PIXEL_ID}/events`;

// Middleware para o servidor entender JSON
app.use(express.json( ));

// --- Função de Hash (SHA-256) ---
function sha256(data) {
  if (data === null || typeof data === 'undefined') {
    return null;
  }
  return crypto.createHash('sha256').update(data).digest('hex');
}

// =================================================================
// ROTA DE PRODUÇÃO - /process-and-send
// =================================================================
app.post('/process-and-send', async (req, res) => {
  try {
    const item = req.body;

    // Extração, Hashing e Montagem do Payload (lógica original)
    const firstName = item.data.lead.firstName;
    const lastName = item.data.lead.lastName;
    const city = item.data.pressel_event.city;
    const state = item.data.pressel_event.state;
    const fbp = item.data.pressel_event.fbp;
    const fbc = item.data.pressel_event.fbclid;
    const userAgent = item.data.pressel_event.useragent;
    const ipAddress = item.data.pressel_event.ip;
    const eventName = item.event;
    const eventSourceUrl = item.data.pressel_event.urlOrigin;
    const value = parseFloat(item.body.valor);
    const currency = 'BRL';
    const eventTime = Math.floor(new Date(item.body.timestamp).getTime() / 1000);

    const hashedFirstName = firstName ? sha256(firstName.toLowerCase()) : null;
    const hashedLastName = lastName ? sha256(lastName.toLowerCase()) : null;
    const hashedCity = city ? sha256(city.toLowerCase().replace(/\s/g, '')) : null;
    const hashedState = state ? sha256(state.toLowerCase().replace(/\s/g, '')) : null;

    const metaPayload = {
      data: [{
        event_name: eventName,
        event_time: eventTime,
        event_source_url: eventSourceUrl,
        action_source: 'website',
        user_data: { fn: hashedFirstName, ln: hashedLastName, ct: hashedCity, st: hashedState, client_ip_address: ipAddress, client_user_agent: userAgent, fbp: fbp, fbc: fbc },
        custom_data: { currency: currency, value: value },
      }],
    };

    // Envio para a API da Meta
    console.log('Enviando payload de PRODUÇÃO para a Meta:', JSON.stringify(metaPayload, null, 2));
    const metaResponse = await axios.post(META_API_URL, metaPayload, { params: { access_token: META_ACCESS_TOKEN } });
    console.log('Resposta da Meta API (Produção):', metaResponse.data);
    res.status(200).json({ success: true, message: 'Evento de produção enviado com sucesso.', meta_response: metaResponse.data });

  } catch (error) {
    // Tratamento de erro (lógica original)
    console.error('Ocorreu um erro na rota de produção:');
    if (error.response) {
      console.error('Erro na API da Meta:', error.response.data);
      res.status(502).json({ success: false, message: 'Erro ao enviar dados para a API da Meta.', details: error.response.data });
    } else {
      console.error('Erro interno do servidor:', error.message);
      res.status(400).json({ success: false, message: 'Erro ao processar os dados recebidos.', details: error.message });
    }
  }
});

// =================================================================
// NOVA ROTA DE TESTE - /test-event
// =================================================================
app.get('/test-event', async (req, res) => {
  console.log('Recebida requisição na rota de teste /test-event');
  try {
    // --- 1. Dados Mockados (de Teste) ---
    const testData = {
      firstName: 'João',
      lastName: 'Silva',
      city: 'Rio de Janeiro',
      state: 'RJ',
      fbp: 'fb.1.1658168397652.123456789',
      fbc: null, // É comum não ter o fbc em todos os eventos
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/103.0.0.0 Safari/537.36',
      ipAddress: '187.55.123.255',
      eventName: 'TestEventFromAPI',
      eventSourceUrl: 'https://meusite.com/pagina-de-teste',
      value: 99.90,
      currency: 'BRL',
      eventTime: Math.floor(Date.now( ) / 1000), // Usa o tempo atual
    };

    // --- 2. Hasheando os Dados de Teste ---
    const testPayload = {
      data: [{
        event_name: testData.eventName,
        event_time: testData.eventTime,
        event_source_url: testData.eventSourceUrl,
        action_source: 'website',
        user_data: {
          fn: sha256(testData.firstName.toLowerCase()),
          ln: sha256(testData.lastName.toLowerCase()),
          ct: sha256(testData.city.toLowerCase().replace(/\s/g, '')),
          st: sha256(testData.state.toLowerCase()),
          client_ip_address: testData.ipAddress,
          client_user_agent: testData.userAgent,
          fbp: testData.fbp,
          fbc: testData.fbc,
        },
        custom_data: {
          currency: testData.currency,
          value: testData.value,
        },
      }],
    };

    // --- 3. Envio para a API da Meta ---
    console.log('Enviando payload de TESTE para a Meta:', JSON.stringify(testPayload, null, 2));
    const metaResponse = await axios.post(META_API_URL, testPayload, {
      params: { access_token: META_ACCESS_TOKEN }
    });
    console.log('Resposta da Meta API (Teste):', metaResponse.data);

    // --- 4. Resposta para o navegador/cliente ---
    res.status(200).json({
      success: true,
      message: 'Evento de teste enviado para a Meta com sucesso!',
      sent_payload: testPayload,
      meta_response: metaResponse.data,
    });

  } catch (error) {
    console.error('Ocorreu um erro na rota de teste:');
    if (error.response) {
      console.error('Erro na API da Meta (Teste):', error.response.data);
      res.status(502).json({ success: false, message: 'Erro ao enviar evento de teste para a Meta.', details: error.response.data });
    } else {
      console.error('Erro interno do servidor (Teste):', error.message);
      res.status(500).json({ success: false, message: 'Erro interno ao processar o evento de teste.', details: error.message });
    }
  }
});

// Inicia o servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`-> Rota de produção: POST http://localhost:${PORT}/process-and-send` );
  console.log(`-> Rota de teste:    GET http://localhost:${PORT}/test-event` );
});
