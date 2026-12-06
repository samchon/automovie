import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { IMotionTrajectoryPathClothoid } from "./IMotionTrajectoryPathClothoid";
import type { IMotionTrajectoryPathPose } from "./IMotionTrajectoryPathPose";
import type { IMotionTrajectoryPathStraight } from "./IMotionTrajectoryPathStraight";
import type { IMotionTrajectoryPathTurn } from "./IMotionTrajectoryPathTurn";

/**
 * One laid row of a trajectory's path with where it starts.
 */
export interface IMotionTrajectoryPathRow {
  /** The index of the leg it belongs to. */
  index: number;

  /** The leg. */
  leg: IAutoMovieMotionTrajectory.ILeg;

  /** Its shape. */
  shape:
    | IMotionTrajectoryPathStraight
    | IMotionTrajectoryPathTurn
    | IMotionTrajectoryPathClothoid;

  /** Distance along the path at which the row starts, metres. */
  from: number;

  /** The row's length along the path, metres: its run lengthened by its grade. */
  span: number;

  /** Its run on the ground, metres. */
  run: number;

  /** Metres it gains, 0 when level. */
  rise: number;

  /** Whether the entity goes backward along it. */
  reverse: boolean;

  /** The signed distance rolled where the row starts, metres. */
  progress: number;

  /** The root's X, height and Z where the row starts, metres. */
  x: number;
  y: number;
  z: number;

  /** The heading faced where the row starts, degrees. */
  heading: number;

  /** Where the row has taken the root after a distance along it, from 0 to its span. */
  advance: (along: number) => IMotionTrajectoryPathPose;
}
