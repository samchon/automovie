import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { IAutoMovieMotionHumanBodyFitTypes } from "@automovie/interface";

/** First vault goal outside the film's position or orientation bounds. */
export function vaultMiss(
  result: IAutoMovieMotionHumanBodyFitTypes.IResult,
): IAutoMovieMotionHumanBodyFitTypes.IResidual | undefined {
  return result.residuals.find(
    ({ point, turn }: IAutoMovieMotionHumanBodyFitTypes.IResidual): boolean =>
      point > 1000 * AutoMovieCoreFilmTolerance.SITE ||
      turn > AutoMovieCoreFilmTolerance.SITE_ATTITUDE,
  );
}
