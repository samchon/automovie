/** A time in which some coordinates of a body each follow one cubic. */
export interface IJointStretch {
  /** Second at which it starts. */
  readonly start: number;

  /** Its length. */
  readonly seconds: number;

  /** Four numbers for each coordinate, in the order in which they were asked. */
  readonly curves: readonly Float64Array[];
}
