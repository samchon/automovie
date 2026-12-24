/** A place on a way over a ground. */
export interface IRouteSpot {
  /** Metres over the ground from the begin of the way. */
  readonly ground: number;

  readonly x: number;
  readonly y: number;
  readonly z: number;

  /** Direction of travel about the up axis from +Z toward +X, radians. */
  readonly angle: number;

  /** Metres gained for each metre over the ground. */
  readonly slope: number;
}
