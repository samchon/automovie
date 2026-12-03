import type {
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { composePoseFrames } from "./composePoseFrames";

/*
 * Prepare a rig, every row or the given ancestor closure, for the frames of one
 * admitted pose. An absent root is the identity at the origin.
 */
export function prepareComposePreparedPose(
  rig: IPreparedSkeletonRig,
  closure?: readonly number[],
  output?: composePoseFrames.IFrames,
): (
  articulations: Float64Array,
  root: IAutoMoviePose["root"],
) => composePoseFrames.IFrames {
  const compose: (
    articulations: Float64Array,
    rootRotation: IAutoMovieQuaternion,
    rootTranslation: IAutoMovieVector3,
  ) => composePoseFrames.IFrames = composePoseFrames.prepareComposePoseFrames(
    rig.tables,
    closure,
    output,
  );
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.create();
  return (
    articulations: Float64Array,
    root: IAutoMoviePose["root"],
  ): composePoseFrames.IFrames =>
    compose(
      articulations,
      root?.rotation ?? rotation,
      root?.translation ?? origin,
    );
}
