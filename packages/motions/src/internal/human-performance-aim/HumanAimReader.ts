import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * The aim at a film second, on the aiming person's posture then.
 */
export type HumanAimReader = (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieResult<IAutoMovieMotionHumanPerformanceAim.IResult, IAutoMovieMotionError, null>;
