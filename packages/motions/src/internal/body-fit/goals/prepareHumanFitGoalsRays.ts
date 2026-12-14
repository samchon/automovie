import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFitGoalsLandmark } from "./prepareHumanFitGoalsLandmark";

/**
 * Endpoint-minus-vertex rays; a zero ray does not define an included angle.
 */
export function prepareHumanFitGoalsRays(
  target: IAutoMovieMotionHumanFitGoals.IAngle,
): (bones: IAutoMovieResolvedBones) => [IAutoMovieVector3, IAutoMovieVector3] {
  const atVertex = prepareHumanFitGoalsLandmark(target.points[1]);
  const atFirst = prepareHumanFitGoalsLandmark(target.points[0]);
  const atLast = prepareHumanFitGoalsLandmark(target.points[2]);
  return (
    bones: IAutoMovieResolvedBones,
  ): [IAutoMovieVector3, IAutoMovieVector3] => {
    const vertex: IAutoMovieVector3 = atVertex(bones);
    const u: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      atFirst(bones),
      vertex,
    );
    const v: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      atLast(bones),
      vertex,
    );
    if (
      AutoMovieCoreVector3.length(u) <= 0 ||
      AutoMovieCoreVector3.length(v) <= 0
    )
      throw new Error("An included angle needs two nonzero rays");
    return [u, v];
  };
}
