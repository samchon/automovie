import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";

/**
 * A clothoid or Bloss row's curvature law, before its pieces are placed.
 */
export interface IMotionTrajectoryPathCurve {
  /** The curvature at the row's start, one over metres. */
  start: number;

  /** The curvature's rate per horizontal metre. */
  rate: number;

  /** Whether `transition` inserted it, else an explicit clothoid leg. */
  inserted: boolean;

  /** The Bloss easement it is part of; a linear clothoid when absent. */
  bloss?: IMotionTrajectoryPathBloss;
}
