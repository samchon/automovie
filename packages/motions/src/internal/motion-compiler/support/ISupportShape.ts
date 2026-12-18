import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { SupportJointAngles } from "./SupportJointAngles";

/** A whole-body shape in settled numbers. */
export interface ISupportShape {
  /** Forward tilt, degrees. */
  pitch: number;

  /** Tilt toward the right, degrees. */
  roll: number;

  /** Turn from the heading the action is entered on, degrees. */
  yaw: number;

  /** Height added to the root, a share of the stature. */
  lift: number;

  /** The stated angles. */
  joints: SupportJointAngles;

  /** The bone that keeps its upright attitude. */
  upright?: AutoMovieHumanoidBone;

  /** The share of its range no unstated angle exceeds. */
  within?: number;
}
