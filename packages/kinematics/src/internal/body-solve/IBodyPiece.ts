/** A time span over which one smooth quadratic spline runs. */
export interface IBodyPiece {
  readonly from: number;
  readonly to: number;
  /** Knots with the repeated ones at an end where the curve has a value of its own. */
  readonly knots: readonly number[];
  /** The first of its controls among those of all pieces. */
  readonly first: number;
}
