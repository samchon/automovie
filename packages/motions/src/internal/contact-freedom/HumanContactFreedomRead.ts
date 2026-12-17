import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One contact freedom in the limb's rest frame, at action-local seconds. */
export type HumanContactFreedomRead = (
  t: number,
  contact: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
) => IAutoMovieResult<IAutoMovieMotionContactFreedom | undefined, IAutoMovieMotionError, null>;
