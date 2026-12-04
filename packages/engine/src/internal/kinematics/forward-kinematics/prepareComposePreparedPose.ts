import type {
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import type { IPoseFrames } from "./IPoseFrames";
import { prepareComposePoseFrames } from "./prepareComposePoseFrames";

/**
 * Compose admitted frames with the identity at the origin as the default root.
 */
export function prepareComposePreparedPose(
  rig: IPreparedSkeletonRig,
  closure?: readonly number[],
  output?: IPoseFrames,
): (
  articulations: Float64Array,
  root: IAutoMoviePose["root"],
) => IPoseFrames {
  const compose: (
    articulations: Float64Array,
    rootRotation: IAutoMovieQuaternion,
    rootTranslation: IAutoMovieVector3,
  ) => IPoseFrames = prepareComposePoseFrames(
    rig.tables,
    closure,
    output,
  );
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.create();
  return (
    articulations: Float64Array,
    root: IAutoMoviePose["root"],
  ): IPoseFrames =>
    compose(
      articulations,
      root?.rotation ?? rotation,
      root?.translation ?? origin,
    );
}
