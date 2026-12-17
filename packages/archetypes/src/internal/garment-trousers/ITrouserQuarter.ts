/** Finished widths of one quarter, measured from its centre seam. */
export interface ITrouserQuarter {
  /** Centre take-up at the waist. */
  readonly centre: number;
  /**
   * Drafted widths from the centre seam to the outseam at the waist, each
   * measured level and each dart apex above the seat, in increasing drop.
   * The first drop is zero. A width includes the open run of the dart.
   */
  readonly outline: readonly { readonly drop: number; readonly width: number }[];
  /** Seat width at the quadrant boundary. */
  readonly seat: number;
  /** Crotch extension beyond the centre line, as a negative abscissa. */
  readonly tip: number;
  /** Leg sections below the fork. Each inset applies to the inseam and the outseam alike. */
  readonly legs: readonly { readonly drop: number; readonly inset: number }[];
  /** A vertical dart, with its axis measured from the centre line at the waist. */
  readonly dart: { readonly axis: number; readonly intake: number; readonly depth: number } | null;
}
