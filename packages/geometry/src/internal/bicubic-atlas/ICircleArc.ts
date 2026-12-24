/** One cubic arc of the unit circle. */
export interface ICircleArc {
  /** Distance of each inner control from its end, along the tangent. */
  handle: number;

  /** Most that the cubic's radius departs from 1. */
  miss: number;
}
