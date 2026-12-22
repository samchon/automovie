import type { IAutoMovieMotionHumanJoints as Joints, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IFloorBearing } from "./IFloorBearing";

/** A posture that the body rests in on its way over the floor. */
export interface IFloorStage {
  second: number;

  /** The root's world attitude. */
  rotation: IAutoMovieQuaternion;

  /** Clinical degrees. A bone left out keeps what it has on entry. */
  joints: Joints.Angles;
  bearings: readonly IFloorBearing[];

  /** The root's world place where it is known, as on entry. The bearings decide it when absent. */
  root?: IAutoMovieVector3;

  /** World metres that the body travels over the floor from the stage before, beyond what the postures move it. */
  travel?: IAutoMovieVector3;
}
