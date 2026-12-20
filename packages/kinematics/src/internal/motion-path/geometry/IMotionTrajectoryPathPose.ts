/**
 * A place on the path, metres, the heading faced, degrees, the curvature
 * there, one over metres, its rate per metre of ground and that rate's own
 * rate.
 */
export interface IMotionTrajectoryPathPose {
  x: number;
  y: number;
  z: number;
  heading: number;
  curvature: number;
  rate: number;
  second: number;
}
