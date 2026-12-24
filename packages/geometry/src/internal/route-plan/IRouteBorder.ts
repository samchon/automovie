/**
 * Where the ground may break off or bend: a line from a point, or a circle about
 * it. World metres on the plan.
 */
export interface IRouteBorder {
  readonly x: number;
  readonly z: number;
  /** From the point to the end of the line, 0 for a circle. */
  readonly dx: number;
  readonly dz: number;
  /** Radius of the circle, 0 for a line. */
  readonly radius: number;
  /** Distance from it within which a point still lies on it. */
  readonly rim: number;
}
