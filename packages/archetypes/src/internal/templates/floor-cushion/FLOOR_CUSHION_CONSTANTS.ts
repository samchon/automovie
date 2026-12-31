export const FLOOR_CUSHION_CONSTANTS = {
  build: { handleFree: 0.6, pinch: 0.46, back: 0.25 } as const,
  profile: {
    below: [{ up: 0, out: 0.8 }],
    seam: { up: 0.42, out: 0.96 },
    above: [{ up: 0.5, out: 1 }, { up: 1, out: 0.64 }],
  } as const,
};
