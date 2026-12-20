/** Independent specimen measurements for street tests, metres and kilograms. */
export const STREET_INPUTS = {
  trafficCone: { baseHeight: 0.025 },
  bollard: {},
  hydrant: { diameter: 0.22, mass: 120 },
  lampPost: { baseHeight: 0.3, mass: 32 },
  signPost: { headHeight: 0.003, mass: 12 },
} as const;

/** A small cone whose base and taper differ from the Brimar 28 inch class. */
export const SMALL_CONE = {
  model: "cone 18 in", baseHeight: 0.02, base: 0.26, foot: 0.18, tip: 0.04, mass: 1.6,
} as const;
