/**
 * One band: the normalized coefficients of a band-pass section in direct form
 * I, run twice in cascade, and its linear gain. The sections' history is kept
 * apart from these prepared coefficients, as Godot's `AudioFilterSW` keeps its
 * `Coeffs` apart from each `Processor`'s history.
 */
export interface IRoomToneBand {
  /** Linear gain of the band. */
  readonly gain: number;

  /** Numerator b0 (b1 is 0 and b2 is −b0). */
  readonly b0: number;

  /** Denominator a1. */
  readonly a1: number;

  /** Denominator a2. */
  readonly a2: number;
}
