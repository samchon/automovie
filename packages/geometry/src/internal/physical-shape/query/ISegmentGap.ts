/** The gap between a convex shape and one place of a segment that is widened evenly along its length. */
export interface ISegmentGap {
  /** Metres from the shape, less the radius at the place. */
  readonly gap: number;

  /** Rise of the gap for each unit of the parameter. At a kink it is that of either side, or between them. */
  readonly slope: number;

  /** Metres from the core of the shape, whose square is a quadratic function over each feature. Below 0 it is not one. */
  readonly reach: number;
}
