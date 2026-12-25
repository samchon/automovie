const CLOTH = {
  length: 1.6,
  width: 0.28,
  thickness: 0.004,
  arealMass: 0.25,
} as const;

/** The roll's section takes the cloth of two wraps, 0.00224 m2. */
const WORN = {
  ...CLOTH,
  neckRadius: 0.065,
  gatherDiameter: 0.06,
  tailWidth: 0.09,
} as const;

/** One layout of each drape. The sizes are estimates that an author can state over. */
export const SCARF_REFERENCE = {
  flat: { drape: "flat", ...CLOTH },
  drapedOpen: { drape: "drapedOpen", ...WORN, leftTailLength: 0.55 },
  singleLoop: { drape: "singleLoop", ...WORN, leftTailLength: 0.26 },
  parisKnot: {
    drape: "parisKnot",
    ...WORN,
    leftTailLength: 0.2,
    knotSize: 0.07,
  },
} as const;
