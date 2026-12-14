/**
 * A join where the curvature jumps: the leg after it, its distance along the
 * path, metres, and the curvatures before and after, one over metres.
 */
export interface IMotionTrajectoryPathJoin {
  index: number;
  distance: number;
  before: number;
  after: number;
}
