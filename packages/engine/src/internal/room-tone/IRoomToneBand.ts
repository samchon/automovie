/**
 * One band: a band-pass section in direct form I run twice in cascade, with its
 * normalized coefficients, its linear gain and both stages' state.
 */
export interface IRoomToneBand {
  /** Linear gain of the band. */
  gain: number;

  /** Numerator b0 (b1 is 0 and b2 is −b0). */
  b0: number;

  /** Denominator a1. */
  a1: number;

  /** Denominator a2. */
  a2: number;

  /**
   * Each stage's last two inputs and outputs, `[x1, x2, y1, y2]` of the first
   * stage, then of the second.
   */
  state: number[];
}
