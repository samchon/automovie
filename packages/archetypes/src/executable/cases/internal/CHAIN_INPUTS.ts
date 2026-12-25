/** Fixed designs for the two chain motion cases. All lengths are metres. */
export const CHAIN_INPUTS = {
  fish: {
    length: 0.3175,
    peduncle: 0.269875,
    sections: [
      { width: 0.012, depth: 0.022 },
      { width: 0.025, depth: 0.046 },
      { width: 0.038, depth: 0.07 },
      { width: 0.034, depth: 0.062 },
      { width: 0.027, depth: 0.049 },
      { width: 0.019, depth: 0.037 },
      { width: 0.014, depth: 0.025 },
    ],
    caudalSpread: 0.076,
    dorsalHeight: 0.025,
    pectoralLength: 0.025,
    finThickness: 0.002,
  },
  snake: {
    length: 0.99,
    mass: 0.45,
    headRadius: 0.012,
    radii: [
      0.009, 0.01, 0.011, 0.012, 0.013, 0.013, 0.013,
      0.013, 0.013, 0.013, 0.013, 0.008, 0.002,
    ],
  },
} as const;
