import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

/*
 * The striking action's free trajectory: its posture at a film second before any
 * committed stop moves it.
 * Parameter seconds: Film seconds.
 * Parameter channels: Optional demands whose observed values equal the complete
 * trajectory; unsupported producers return the complete posture.
 * Parameter resolution: Optional exact FK supplier borrowed only for this
 * synchronous sample, never retained by the trajectory.
 * Parameter projection: Optional lazy genuine same-body ROM metadata supplier for
 * this unchanged-table sample; never retained, and legacy trajectories may
 * ignore it.
 * Returns: The posture.
 */
export type HumanWeaponTrajectory = (
  seconds: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: () => IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture;
