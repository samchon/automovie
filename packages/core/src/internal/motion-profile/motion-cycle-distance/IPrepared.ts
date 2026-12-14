import type { IAutoMovieSpeedProfile } from "@automovie/interface";

import type { IPhase as IMotionCycleDistancePhase } from "./IPhase";

/** A distance cycle made ready to read. */
export interface IPrepared {
  /** The profile read. */
  profile: IAutoMovieSpeedProfile.IProfile;

  /** The profile's phases, each with its turns, in the profile's order. */
  phases: readonly IMotionCycleDistancePhase[];

  /** Turns completed at the end of the last phase; 0 without a phase. */
  total: number;

  /** Stride length in metres at a speed in metres per second. */
  length: (speed: number) => number;
}
