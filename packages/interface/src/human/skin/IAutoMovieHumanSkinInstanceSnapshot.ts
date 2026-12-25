import type { IAutoMovieRigPose } from "../../rig/IAutoMovieRigPose";

/** Immutable snapshot of one posed realistic Human instance's mutable state. */
export interface IAutoMovieHumanSkinInstanceSnapshot {
  /** Pose revision counter at snapshot capture. */
  revision: number;

  /** Deep copy of the active pose as it was asked for, channels of the face included. */
  pose: IAutoMovieRigPose;
}
