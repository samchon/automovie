/** Synthetic grip, stock and working geometry for the personal-care cases. */
export const CARE_INPUTS = {
  tissue: { kind: "tissue", length: 0.203, width: 0.213, thickness: 0.0005, mass: 0.0016 },
  comb: { kind: "comb", length: 0.133, width: 0.026, thickness: 0.0035, mass: 0.015 },
  toothbrush: { kind: "toothbrush", length: 0.185, width: 0.011, mass: 0.021, headLength: 0.028, headHeight: 0.017 },
  lipstick: { kind: "lipstick", exposure: 0.015, tipDiameter: 0.0126, mass: 0.02 },
  razor: { kind: "razor", width: 0.014, headWidth: 0.04, headHeight: 0.0224, headLength: 0.015 },
  tube: { kind: "tube", mass: 0.068, capLength: 0.015, capDiameter: 0.012, capTravel: 720 },
} as const;
