/** How a way turns at a place between two of its legs, or ends. */
export interface IWayTurn {
  /** Metres that the borders of a corner are drawn out along the way, more than 0 to the right. */
  readonly skew: number;

  /** Metres of both legs that a bend takes away on the plan, 0 for a corner. */
  readonly tangent: number;

  /** Radius of the middle of the bend, metres, 0 for a corner. */
  readonly radius: number;

  /** Half of the angle of the bend, radians, 0 for a corner. */
  readonly angle: number;

  /** 1 where the bend turns to the right, along +X of the leg before it, and -1 to the left. */
  readonly side: number;

  /** Metres along the way on either side of the place that stay level. */
  readonly level: number;
}
