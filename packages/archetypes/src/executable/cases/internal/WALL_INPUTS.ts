/** Authored intact masses and dimensions for the capture and impact cases. */
export const WALL_INPUTS = {
  full: {
    location: { file: "src/executable/cases/internal/WALL_INPUTS.ts", line: 3, column: 9 },
    kind: "full", height: 2.5, length: 2.4384, thickness: 0.2, mass: 1250,
  },
  low: {
    location: { file: "src/executable/cases/internal/WALL_INPUTS.ts", line: 7, column: 8 },
    kind: "low", height: 0.8, length: 2, thickness: 0.3, mass: 600,
  },
} as const;

/** Four courses of loose blocks and a synthetic fracture threshold in joules. */
export const BREACHING = {
  ...WALL_INPUTS.full,
  breach: { centre: 0, bottom: 0.8, width: 0.9, height: 0.85 },
  fractureEnergy: 2000,
} as const;
