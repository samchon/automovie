/** Fixed designs for the two chain motion cases. All lengths are metres. */
export const CHAIN_INPUTS = {
  fish: {
    length: 0.3175,
    peduncle: 0.269875,
    widths: [0.012, 0.025, 0.038, 0.034, 0.027, 0.019, 0.014],
    depths: [0.022, 0.046, 0.07, 0.062, 0.049, 0.037, 0.025],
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
