import type {
  IAutoMoviePoseKeypoint,
  IAutoMovieResolvedBones,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieEngineProjection } from "../../film/AutoMovieEngineProjection";
import { AutoMovieEngineMatrix4 } from "../../math/AutoMovieEngineMatrix4";
import { prepareKeypointProjection } from "./prepareKeypointProjection";

export function prepareScenePoseKeypoints(
  demand: AutoMovieEngineProjection.IKeypointDemand,
  placement: IAutoMovieTransform,
): (
  bones: IAutoMovieResolvedBones,
  camera: AutoMovieEngineProjection.IPoseKeypointCamera,
) => IAutoMoviePoseKeypoint[] {
  return prepareKeypointProjection(
    demand,
    AutoMovieEngineMatrix4.compose(
      placement.translation,
      placement.rotation,
      placement.scale,
    ),
  );
}
