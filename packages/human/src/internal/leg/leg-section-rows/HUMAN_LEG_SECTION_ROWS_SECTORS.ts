import type { IAutoMovieHumanLegSectionRows } from "@automovie/interface";

/** The eight sectors, sector `j` following guide `j`; each owns 33 of the section's 264 knot spans. */
export const HUMAN_LEG_SECTION_ROWS_SECTORS: readonly IAutoMovieHumanLegSectionRows.ISector[] = [
  // thigh quadricepsAnterior: rectus femoris with the front of the vastus lateralis, between the anterior (0 degrees) and the anterolateral guide (45 degrees); held-out deviation 0.0014 to 0.0117.
  // shank tibialisAnterior: front of the anterior compartment beside the tibial crest, between the anterior (0 degrees) and the anterolateral guide (45 degrees); held-out deviation 0.002 to 0.018.
  {
    thigh: "quadricepsAnterior",
    shank: "tibialisAnterior",
    thighRows: [
      { segment: "thigh", share: 0.25, values: [0.0072] },
      { segment: "thigh", share: 0.35, values: [0.0063] },
      { segment: "thigh", share: 0.5, values: [0.0074] },
      { segment: "thigh", share: 0.65, values: [0.0031] },
      { segment: "thigh", share: 0.8, values: [0.0024] },
      { segment: "thigh", share: 0.9, values: [0.0062] },
      { segment: "thigh", share: 1, values: [0.0096] },
    ],
    shankRows: [
      { segment: "shank", share: 0.07, values: [0.0115] },
      { segment: "shank", share: 0.15, values: [-0.0028] },
      { segment: "shank", share: 0.25, values: [0.0049] },
      { segment: "shank", share: 0.35, values: [0.0094] },
      { segment: "shank", share: 0.5, values: [0.006] },
      { segment: "shank", share: 0.65, values: [0.0033] },
      { segment: "shank", share: 0.8, values: [0.0069] },
      { segment: "shank", share: 0.9, values: [0.0046] },
    ],
  },

  // thigh vastusLateralis: vastus lateralis, between the anterolateral (45 degrees) and the lateral guide (90 degrees); held-out deviation 0.0003 to 0.0071.
  // shank extensorMass: extensor mass, the tibialis anterior and the extensor digitorum, between the anterolateral (45 degrees) and the lateral guide (90 degrees); held-out deviation 0.0017 to 0.015.
  {
    thigh: "vastusLateralis",
    shank: "extensorMass",
    thighRows: [
      { segment: "thigh", share: 0.25, values: [0.0003] },
      { segment: "thigh", share: 0.35, values: [-0.0007] },
      { segment: "thigh", share: 0.5, values: [-0.0016] },
      { segment: "thigh", share: 0.65, values: [0.0003] },
      { segment: "thigh", share: 0.8, values: [0.0038] },
      { segment: "thigh", share: 0.9, values: [-0.0018] },
      { segment: "thigh", share: 1, values: [-0.0052] },
    ],
    shankRows: [
      { segment: "shank", share: 0.07, values: [0.003] },
      { segment: "shank", share: 0.15, values: [-0.0025] },
      { segment: "shank", share: 0.25, values: [-0.0013] },
      { segment: "shank", share: 0.35, values: [-0.0007] },
      { segment: "shank", share: 0.5, values: [-0.0008] },
      { segment: "shank", share: 0.65, values: [-0.0005] },
      { segment: "shank", share: 0.8, values: [0.0008] },
      { segment: "shank", share: 0.9, values: [0] },
    ],
  },

  // thigh iliotibialBand: iliotibial band over the lateral intermuscular septum, flat, between the lateral (90 degrees) and the posterolateral guide (135 degrees); held-out deviation 0.0028 to 0.0133.
  // shank peroneals: peroneal muscles over the fibula, between the lateral (90 degrees) and the posterolateral guide (135 degrees); held-out deviation 0.0023 to 0.0053.
  {
    thigh: "iliotibialBand",
    shank: "peroneals",
    thighRows: [
      { segment: "thigh", share: 0.25, values: [0.0016] },
      { segment: "thigh", share: 0.35, values: [0.0021] },
      { segment: "thigh", share: 0.5, values: [0.0001] },
      { segment: "thigh", share: 0.65, values: [-0.0027] },
      { segment: "thigh", share: 0.8, values: [0.0081] },
      { segment: "thigh", share: 0.9, values: [0.013] },
      { segment: "thigh", share: 1, values: [0.0116] },
    ],
    shankRows: [
      { segment: "shank", share: 0.07, values: [0.0074] },
      { segment: "shank", share: 0.15, values: [0.0062] },
      { segment: "shank", share: 0.25, values: [0.0043] },
      { segment: "shank", share: 0.35, values: [0.0032] },
      { segment: "shank", share: 0.5, values: [0.0024] },
      { segment: "shank", share: 0.65, values: [0] },
      { segment: "shank", share: 0.8, values: [0.0013] },
      { segment: "shank", share: 0.9, values: [0.0027] },
    ],
  },

  // thigh bicepsFemoris: biceps femoris, between the posterolateral (135 degrees) and the posterior guide (180 degrees); held-out deviation 0.0009 to 0.0067.
  // shank gastrocnemiusLateral: lateral head of the gastrocnemius and the soleus under it, between the posterolateral (135 degrees) and the posterior guide (180 degrees); held-out deviation 0.0015 to 0.0167.
  {
    thigh: "bicepsFemoris",
    shank: "gastrocnemiusLateral",
    thighRows: [
      { segment: "thigh", share: 0.25, values: [0.0003] },
      { segment: "thigh", share: 0.35, values: [-0.0004] },
      { segment: "thigh", share: 0.5, values: [0.001] },
      { segment: "thigh", share: 0.65, values: [0.0001] },
      { segment: "thigh", share: 0.8, values: [0.0067] },
      { segment: "thigh", share: 0.9, values: [0.0101] },
      { segment: "thigh", share: 1, values: [0.0092] },
    ],
    shankRows: [
      { segment: "shank", share: 0.07, values: [0.0021] },
      { segment: "shank", share: 0.15, values: [0.001] },
      { segment: "shank", share: 0.25, values: [0.0029] },
      { segment: "shank", share: 0.35, values: [0.0029] },
      { segment: "shank", share: 0.5, values: [0.0017] },
      { segment: "shank", share: 0.65, values: [0.0032] },
      { segment: "shank", share: 0.8, values: [0.0041] },
      { segment: "shank", share: 0.9, values: [-0.0173] },
    ],
  },

  // thigh hamstringMedial: semitendinosus and the semimembranosus, between the posterior (180 degrees) and the posteromedial guide (225 degrees); held-out deviation 0.0013 to 0.0042.
  // shank gastrocnemiusMedial: medial head of the gastrocnemius, the lower and larger, between the posterior (180 degrees) and the posteromedial guide (225 degrees); held-out deviation 0.002 to 0.0269.
  {
    thigh: "hamstringMedial",
    shank: "gastrocnemiusMedial",
    thighRows: [
      { segment: "thigh", share: 0.25, values: [0.0041] },
      { segment: "thigh", share: 0.35, values: [0.0012] },
      { segment: "thigh", share: 0.5, values: [0.0005] },
      { segment: "thigh", share: 0.65, values: [-0.0005] },
      { segment: "thigh", share: 0.8, values: [0.0024] },
      { segment: "thigh", share: 0.9, values: [-0.0026] },
      { segment: "thigh", share: 1, values: [-0.0146] },
    ],
    shankRows: [
      { segment: "shank", share: 0.07, values: [-0.004] },
      { segment: "shank", share: 0.15, values: [0.0051] },
      { segment: "shank", share: 0.25, values: [0.0034] },
      { segment: "shank", share: 0.35, values: [0.0034] },
      { segment: "shank", share: 0.5, values: [0] },
      { segment: "shank", share: 0.65, values: [0.0022] },
      { segment: "shank", share: 0.8, values: [0.0043] },
      { segment: "shank", share: 0.9, values: [0.015] },
    ],
  },

  // thigh gracilisMagnus: gracilis and the adductor magnus, between the posteromedial (225 degrees) and the medial guide (270 degrees); held-out deviation 0.001 to 0.0223.
  // shank soleusMedial: soleus' medial part, between the posteromedial (225 degrees) and the medial guide (270 degrees); held-out deviation 0.0005 to 0.0055.
  {
    thigh: "gracilisMagnus",
    shank: "soleusMedial",
    thighRows: [
      { segment: "thigh", share: 0.25, values: [0.0018] },
      { segment: "thigh", share: 0.35, values: [0.0039] },
      { segment: "thigh", share: 0.5, values: [0.0017] },
      { segment: "thigh", share: 0.65, values: [0.0006] },
      { segment: "thigh", share: 0.8, values: [0.002] },
      { segment: "thigh", share: 0.9, values: [0.0045] },
      { segment: "thigh", share: 1, values: [0.0065] },
    ],
    shankRows: [
      { segment: "shank", share: 0.07, values: [0.0064] },
      { segment: "shank", share: 0.15, values: [0.0018] },
      { segment: "shank", share: 0.25, values: [0.0034] },
      { segment: "shank", share: 0.35, values: [0.0008] },
      { segment: "shank", share: 0.5, values: [0.0016] },
      { segment: "shank", share: 0.65, values: [0.0001] },
      { segment: "shank", share: 0.8, values: [0.0005] },
      { segment: "shank", share: 0.9, values: [-0.0021] },
    ],
  },

  // thigh adductorLongus: adductor longus with the sartorius, between the medial (270 degrees) and the anteromedial guide (315 degrees); held-out deviation 0.0016 to 0.0079.
  // shank medialBorder: medial border of the tibia, between the medial (270 degrees) and the anteromedial guide (315 degrees); held-out deviation 0.0015 to 0.0094.
  {
    thigh: "adductorLongus",
    shank: "medialBorder",
    thighRows: [
      { segment: "thigh", share: 0.25, values: [0.0029] },
      { segment: "thigh", share: 0.35, values: [0.0017] },
      { segment: "thigh", share: 0.5, values: [0.0006] },
      { segment: "thigh", share: 0.65, values: [-0.002] },
      { segment: "thigh", share: 0.8, values: [0.0004] },
      { segment: "thigh", share: 0.9, values: [-0.0037] },
      { segment: "thigh", share: 1, values: [0.0012] },
    ],
    shankRows: [
      { segment: "shank", share: 0.07, values: [0.0025] },
      { segment: "shank", share: 0.15, values: [0.0026] },
      { segment: "shank", share: 0.25, values: [0.0036] },
      { segment: "shank", share: 0.35, values: [0.0048] },
      { segment: "shank", share: 0.5, values: [0.0029] },
      { segment: "shank", share: 0.65, values: [0.0042] },
      { segment: "shank", share: 0.8, values: [0.0001] },
      { segment: "shank", share: 0.9, values: [-0.0019] },
    ],
  },

  // thigh vastusMedialis: vastus medialis, between the anteromedial (315 degrees) and the anterior guide (0 degrees); held-out deviation 0.0024 to 0.0129.
  // shank tibialFace: subcutaneous medial tibial face, flat, between the anteromedial (315 degrees) and the anterior guide (0 degrees); held-out deviation 0.0016 to 0.0103.
  {
    thigh: "vastusMedialis",
    shank: "tibialFace",
    thighRows: [
      { segment: "thigh", share: 0.25, values: [-0.0012] },
      { segment: "thigh", share: 0.35, values: [-0.0027] },
      { segment: "thigh", share: 0.5, values: [0.0036] },
      { segment: "thigh", share: 0.65, values: [0.0059] },
      { segment: "thigh", share: 0.8, values: [0.0041] },
      { segment: "thigh", share: 0.9, values: [0.0031] },
      { segment: "thigh", share: 1, values: [0.0083] },
    ],
    shankRows: [
      { segment: "shank", share: 0.07, values: [0.0092] },
      { segment: "shank", share: 0.15, values: [-0.0042] },
      { segment: "shank", share: 0.25, values: [0.0012] },
      { segment: "shank", share: 0.35, values: [-0.0024] },
      { segment: "shank", share: 0.5, values: [-0.0048] },
      { segment: "shank", share: 0.65, values: [-0.0022] },
      { segment: "shank", share: 0.8, values: [0.0051] },
      { segment: "shank", share: 0.9, values: [0.0032] },
    ],
  },
];
