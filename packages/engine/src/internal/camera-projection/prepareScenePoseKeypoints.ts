import type {
  IAutoMoviePoseKeypoint,
  IAutoMovieResolvedBones,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieEngineProjection } from "../../film/AutoMovieEngineProjection";
import { prepareKeypointProjection } from "./prepareKeypointProjection";
import { compose } from "../matrix/matrix4";

export function prepareScenePoseKeypoints(
  demand: AutoMovieEngineProjection.IKeypointDemand,
  placement: IAutoMovieTransform,
): (
  bones: IAutoMovieResolvedBones,
  camera: AutoMovieEngineProjection.IPoseKeypointCamera,
) => IAutoMoviePoseKeypoint[] {
  return prepareKeypointProjection(
    demand,
    compose(
      placement.translation,
      placement.rotation,
      placement.scale,
    ),
  );
}
