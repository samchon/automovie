/** Authored intact masses and dimensions for the capture and impact cases. */
export const WALL_INPUTS = {
  full: {
    kind: "full", height: 2.5, length: 2.4384, thickness: 0.2, mass: 1250,
  },
  low: {
    kind: "low", height: 0.8, length: 2, thickness: 0.3, mass: 600,
  },
} as const;
