/**
 * Explicit author measurements for watercraft specimens and scenic profiles
 * that publish no single figure for those dimensions.
 */
export const WATERCRAFT_INPUTS = {
  boatMeasurements: {
    whitehall17: { draft: 0.15 },
  },
  dinghy: {
    mass: 82,
  },
  scenicShip: {
    oared: {
      kind: "oared",
      length: 20,
      beam: 4.4,
      draft: 0.8,
      freeboard: 0.65,
      mass: 8000,
    },
    squareSail: {
      kind: "squareSail",
      length: 44,
      beam: 9,
      draft: 2.4,
      freeboard: 2.5,
      mass: 200000,
    },
    wheelhouse: {
      kind: "wheelhouse",
      length: 19,
      beam: 5.4,
      draft: 1.1,
      freeboard: 1,
      mass: 24000,
    },
  },
} as const;
