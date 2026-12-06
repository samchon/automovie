import { AutoMovieEngineVector3 } from "@automovie/engine";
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
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      atFirst(bones),
      vertex,
    );
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      atLast(bones),
      vertex,
    );
    if (
      AutoMovieEngineVector3.length(u) <= 0 ||
      AutoMovieEngineVector3.length(v) <= 0
    )
      throw new Error("An included angle needs two nonzero rays");
    return [u, v];
  };
}
