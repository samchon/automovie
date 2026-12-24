/**
 * What is known of a surface all around a line where it is one sheet: every line beside it that runs
 * the same way passes through it once, from outside.
 */
export interface ISurfaceSheet {
  /** Least cosine of the angle between the way back along the line and a normal of it, above 0. */
  readonly against: number;

  /** Greatest turn of its normal for each metre over it, radians. `Infinity` where it has an edge. */
  readonly bend: number;

  /** Whether all of it lies in one plane. */
  readonly flat: boolean;
}
