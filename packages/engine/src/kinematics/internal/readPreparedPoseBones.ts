import type { IAutoMoviePose, IAutoMovieResolvedBone } from "@automovie/interface";

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { composePoseFrames } from "./composePoseFrames";
import { composePreparedPose } from "./composePreparedPose";

/*
 * The demanded bones of one admitted pose as fresh records, parent first.
 */
export function readPreparedPoseBones(
  rig: IPreparedSkeletonRig,
  demand: IPreparedPoseDemand,
  articulations: Float64Array,
  root: IAutoMoviePose["root"],
): IAutoMovieResolvedBone[] {
  const frames: composePoseFrames.IFrames = composePreparedPose(
    rig,
    articulations,
    root,
    demand.closure,
  );
  return demand.rows.map(
    (row: number): IAutoMovieResolvedBone =>
      composePoseFrames.bone(rig.tables.names, frames, row),
  );
}
