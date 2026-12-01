import type { IAutoMoviePose } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { composePoseFrames } from "./composePoseFrames";

/*
 * Compose the frames of one admitted pose on fresh tables: every row, or the
 * given ancestor closure. An absent root is the identity at the origin.
 */
export function composePreparedPose(
  rig: IPreparedSkeletonRig,
  articulations: Float64Array,
  root: IAutoMoviePose["root"],
  closure?: readonly number[],
): composePoseFrames.IFrames {
  const frames: composePoseFrames.IFrames = composePoseFrames.frames(
    rig.tables.count,
  );
  composePoseFrames(
    rig.tables,
    articulations,
    root?.rotation ?? AutoMovieEngineQuaternion.identity(),
    root?.translation ?? AutoMovieEngineVector3.create(),
    frames,
    0,
    closure === undefined ? rig.tables.count : closure.length,
    closure,
  );
  return frames;
}
