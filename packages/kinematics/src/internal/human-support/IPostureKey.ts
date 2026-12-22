import type { IAutoMovieMotionHumanJoints as Joints } from "@automovie/interface";

/** A posture that a supported body passes, before its place is known. */
export interface IPostureKey {
  second: number;

  /** Whether the body rests in it. */
  stop: boolean;

  /** Degrees from the level heading of the entry: the turn about the vertical, then the lean and the tilt. */
  yaw: number;
  pitch: number;
  roll: number;

  /** Metres that the hips are over their height on entry. The supports decide it when absent. */
  lift?: number;

  /** Clinical degrees. A bone left out keeps what it has on entry. */
  joints: Joints.Angles;

  /** Whether the body may tip off its supports there. The script decides it when absent. */
  free?: boolean;
}
