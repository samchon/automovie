import type { IAutoMovieMotionHumanJoints as Joints } from "@automovie/interface";

import type { IFloorBearing } from "./IFloorBearing";

/** A floor posture of one figure, before it has a heading or a place. */
export interface IFloorRest {
  /** Degrees that the root leans forward from upright. */
  readonly pitch: number;

  /** Degrees that the leant body then turns about its own long axis, to its left. */
  readonly turn: number;

  /** Clinical degrees. A bone left out keeps what it has on entry. */
  readonly joints: Joints.Angles;
  readonly bearings: readonly IFloorBearing[];
}
