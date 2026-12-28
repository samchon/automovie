/** How the sheet of a magazine's box is worked, design choices. */
export const MAGAZINE_FOLDS = {
  /** Grooves pressed in either side: where each begins and ends, shares of the half depth. */
  grooves: [
    [-0.62, -0.34],
    [-0.06, 0.22],
    [0.5, 0.72],
  ],

  /** Corners that a fold rounds: what is left of its radius toward either side. */
  corner: [
    [0, 1],
    [0.076, 0.617],
    [0.293, 0.293],
    [0.617, 0.076],
    [1, 0],
  ],
} as const;
