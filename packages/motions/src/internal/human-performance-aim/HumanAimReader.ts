import type {
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * The aim at a film second, on the aiming person's posture then.
 */
export type HumanAimReader = (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPerformanceAim.IResult;
