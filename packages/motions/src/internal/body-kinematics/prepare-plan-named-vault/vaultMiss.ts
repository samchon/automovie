import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanBodyFitTypes } from "@automovie/interface";

/** First vault goal outside the film's position or orientation bounds. */
export function vaultMiss(
  result: IAutoMovieMotionHumanBodyFitTypes.IResult,
): IAutoMovieMotionHumanBodyFitTypes.IResidual | undefined {
  return result.residuals.find(
    ({ point, turn }: IAutoMovieMotionHumanBodyFitTypes.IResidual): boolean =>
      point > 1000 * AutoMovieEngineFilmTolerance.SITE ||
      turn > AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
  );
}
