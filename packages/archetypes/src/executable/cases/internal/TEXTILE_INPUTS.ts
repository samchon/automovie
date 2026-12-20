/** Synthetic specimens for contact, mass and motion cases. */
export const TEXTILE_INPUTS = {
  standard: { length: 1.7, shaftDiameter: 0.036, headSpan: 0.53, faceDepth: 0.016, mass: 1.1 },
  parade: { width: 1.8, panelHeight: 0.5, depth: 0.012, poleHeight: 1.4, poleDiameter: 0.034, mass: 1.5 },
  cloth: {
    towel: { id: "towel", model: "towel", width: 0.7, length: 1.35, thickness: 0.0045, arealMass: 0.55 },
    sheet: { id: "sheet", model: "sheet", width: 2.21, length: 2.515, thickness: 0.00035, arealMass: 0.13 },
    flag: {
      id: "flag", model: "flag", width: 0.755, length: 1.215, thickness: 0.00035,
      arealMass: 0.105, staffLength: 1.95, staffDiameter: 0.0275, staffMass: 0.695,
    },
  },
  cord: {
    rope: { id: "rope", model: "rope", length: 9, diameter: 0.02, linearMass: 0.25 },
    lace: { id: "lace", model: "lace", length: 1.2, diameter: 0.004, linearMass: 0.00175 },
  },
} as const;
