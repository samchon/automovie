/**
 * A Bloss easement a row lies on: the whole easement's ground length, metres,
 * the row's offset in it, metres, and its whole curvature change, one over
 * metres. The row's `start` is the curvature at its own start.
 */
export interface IMotionTrajectoryPathBloss {
  full: number;
  offset: number;
  change: number;
}
