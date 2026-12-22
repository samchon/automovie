import type { IAutoMovieMotionPropLaunch as Launch, IAutoMovieVector3 } from "@automovie/interface";

/** What the solved arm gives a prop at its release. */
export interface IFittedRelease {
  /** The velocity of the prop's centre, world metres per second. */
  readonly velocity: IAutoMovieVector3;
  /** The turn in flight that the swing's aim settled. */
  readonly attitude?: Launch["attitude"];
}
