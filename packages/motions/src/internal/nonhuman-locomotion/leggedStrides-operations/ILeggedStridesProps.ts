import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionTrajectory,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import type { ILeggedTableReading } from "../leggedTable-operations/ILeggedTableReading";

/**
 * The inputs that legged strides are planned from.
 */
export interface ILeggedStridesProps<
  Gait extends string,
  Effector extends string,
> {
  reading: ILeggedTableReading<Gait, Effector>;
  trajectory: IAutoMovieMotionTrajectory.IPlan;
  profile: IAutoMovieSpeedProfile.IProfile;
  cues: readonly IAutoMovieMotionLegged.ICue<Gait>[];
  direct: number;
  dissociating: number;
  lead: (distance: number) => IAutoMovieMotionLegged.Lead;
  /** Whether the trajectory departs from a stand, all four feet down. */
  standing: boolean;
}
