import {
  IAutoMovieActionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreFilmTypes } from "../../film/composition/AutoMovieCoreFilmTypes";
import { readTargetPoint } from "../film-shared/readTargetPoint";

/** Resolve an already-gated target at the shot's opening. */
export function resolvedPerformShotPoint(
  context: AutoMovieCoreFilmTypes.IResolvedPerformShotPointContext,
  target: IAutoMovieActionTarget,
): IAutoMovieVector3 {
  const live: IAutoMovieVector3 | null | undefined = context.targetAt?.(
    target,
    0,
  );
  if (live !== null && live !== undefined) return live;
  return readTargetPoint(
    target,
    (node: string): IAutoMovieVector3 | undefined =>
      context.nodePositions.get(node),
    context.formationPoints,
  )!;
}
