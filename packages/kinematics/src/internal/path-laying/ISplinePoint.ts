/** A value through which a spline goes. */
export interface ISplinePoint {
  /** Its parameter. */
  readonly at: number;

  /** One number for each component. */
  readonly value: readonly number[];

  /** The first derivative there, or `null` when the spline chooses it. */
  readonly slope: readonly number[] | null;

  /** The second derivative, at an end with a slope only, or `null`. */
  readonly bend: readonly number[] | null;

  /**
   * Whether the second derivative may jump here. Without it a stated slope takes one
   * more knot beside it, whose value is free.
   */
  readonly hard: boolean;
}
