import type {
  IAutoMoviePoseKeypoint,
  IAutoMovieResolvedBones,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieCoreProjection } from "../../film/camera/AutoMovieCoreProjection";
import { compose } from "../matrix/matrix4";
import { prepareKeypointProjection } from "./prepareKeypointProjection";

export function prepareScenePoseKeypoints(
  demand: AutoMovieCoreProjection.IKeypointDemand,
  placement: IAutoMovieTransform,
): (
  bones: IAutoMovieResolvedBones,
  camera: AutoMovieCoreProjection.IPoseKeypointCamera,
) => IAutoMoviePoseKeypoint[] {
  return prepareKeypointProjection(
    demand,
    compose(placement.translation, placement.rotation, placement.scale),
  );
}
