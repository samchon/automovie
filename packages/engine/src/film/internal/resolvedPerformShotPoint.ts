import {
  IAutoMovieActionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineShot } from "../AutoMovieEngineShot";
import type { AutoMovieEngineFilmTypes } from "../AutoMovieEngineFilmTypes";

/** Resolve an already-gated target at the shot's opening. */
export function resolvedPerformShotPoint(
  context: AutoMovieEngineFilmTypes.IResolvedPerformShotPointContext,
  target: IAutoMovieActionTarget,
): IAutoMovieVector3 {
  const live: IAutoMovieVector3 | null | undefined = context.targetAt?.(
    target,
    0,
  );
  if (live !== null && live !== undefined) return live;
  return AutoMovieEngineShot.resolveTargetPoint(
    target,
    context.nodePositions,
    context.formationPoints,
  )!;
}
