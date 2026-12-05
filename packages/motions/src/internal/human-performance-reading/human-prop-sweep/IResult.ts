import type { IAutoMovieProjectile, IAutoMovieMotionHumanPropOutcome } from "@automovie/interface";

/** The resolved leg, including its prepared flight for playback. */
export interface IResult {
  readonly projectile: IAutoMovieProjectile;
  readonly meeting: IAutoMovieMotionHumanPropOutcome.IMeeting | null;
}
