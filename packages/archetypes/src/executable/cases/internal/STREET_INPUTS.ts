/** Independent specimen measurements for street tests, metres and kilograms. */
export const STREET_INPUTS = {
  trafficCone: { baseHeight: 0.025 },
  bollard: {},
  hydrant: { diameter: 0.22, mass: 120 },
  lampPost: { baseHeight: 0.3, mass: 32 },
  signPost: { blankThickness: 0.003, mass: 12 },
} as const;
