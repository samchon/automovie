/** Reference defaults by bow kind. */
export const BOW_REFERENCE = {
  longbow: { nockHeight: 0.012 },
  recurve: { depth: 0.03, mass: 1.8, draw: 160 },
  horseBow: { depth: 0.025, nockHeight: 0.012, riserLength: 0.25 },
  crossbow: { triggerTravel: 0.01, spanning: "cranequin" },
} as const;
