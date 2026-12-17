import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFlightRelease } from "./IFlightRelease";

/** A two-foot push, planned once for its clock and its playback. */
export interface IFlightTakeoffPlan {
  /** Where the push leaves the body. */
  release: IFlightRelease;

  /** The entered stance as a posture of its displayed joints. */
  entry: IAutoMovieMotionHumanPosture;

  /** The root at the deepest crouch, world metres. */
  down: IAutoMovieVector3;

  /** Seconds spent lowering into the crouch. */
  descent: number;

  /** Seconds spent propelling from the crouch to the release. */
  propulsion: number;

  /** The heel's rise about the ball at the release, degrees. */
  heel: number;

  /** The entered feet, flat on their support. */
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /** What each foot pushes off: the level support it entered on. */
  supports: Record<
    AutoMovieHumanSide,
    | IAutoMovieMotionHumanContactWindowGround
    | IAutoMovieMotionHumanContactWindowPropSupport
  >;
}
