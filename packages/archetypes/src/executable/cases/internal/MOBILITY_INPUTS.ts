/** Test-only hardware from independently chosen grip and support dimensions. */
export const MOBILITY_INPUTS = {
  cane: { kind: "cane", handleDiameter: 0.032, handleLength: 0.13, mass: 0.39 },
  walker: { kind: "walker", variant: "standard", diameter: 0.027, depth: 0.4572, wheelWidth: 0.024 },
  infusionStand: { kind: "infusionStand" },
  Crutch: { shaft: 0.011, baseRadius: 0.023, baseHeight: 0.037, cuffSection: 0.007, topSetback: 0.06 },
  AxillaryCrutch: {
    diameter: 0.022, mass: 1, gripLength: 0.115, gripHeight: 0.81, splitHeight: 0.42,
    railHeight: 0.55, padWidth: 0.18, padDepth: 0.06, padHeight: 0.04,
  },
  LongCane: { diameter: 0.013, mass: 0.2, gripDiameter: 0.019, gripLength: 0.2, length: 1.22 },
} as const;
