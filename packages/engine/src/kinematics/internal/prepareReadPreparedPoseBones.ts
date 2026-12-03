import type {
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { composePoseFrames } from "./composePoseFrames";
import { prepareComposePreparedPose } from "./prepareComposePreparedPose";

/*
 * Prepare a demand for the bones of one admitted pose as fresh records: `list`
 * parent first, `map` by their fixed index.
 */
export function prepareReadPreparedPoseBones(
  rig: IPreparedSkeletonRig,
  demand: IPreparedPoseDemand,
): prepareReadPreparedPoseBones.IReaders {
  const compose: (
    articulations: Float64Array,
    root: IAutoMoviePose["root"],
  ) => composePoseFrames.IFrames = prepareComposePreparedPose(
    rig,
    demand.closure,
  );
  const bone: (
    frames: composePoseFrames.IFrames,
    index: number,
  ) => IAutoMovieResolvedBone = composePoseFrames.prepareBone(rig.tables.names);
  return {
    list: (
      articulations: Float64Array,
      root: IAutoMoviePose["root"],
    ): IAutoMovieResolvedBone[] => {
      const frames: composePoseFrames.IFrames = compose(articulations, root);
      return demand.rows.map(
        (row: number): IAutoMovieResolvedBone => bone(frames, row),
      );
    },
    map: (
      articulations: Float64Array,
      root: IAutoMoviePose["root"],
    ): IAutoMovieResolvedBones => {
      const frames: composePoseFrames.IFrames = compose(articulations, root);
      const bones: (IAutoMovieResolvedBone | undefined)[] = [];
      for (const row of demand.rows) bones[rig.bones[row]!] = bone(frames, row);
      return bones;
    },
  };
}

/*
 * The readers of a prepared demand.
 */
export namespace prepareReadPreparedPoseBones {
  export interface IReaders {
    /*
     * The demanded bones, parent first.
     */
    list: (
      articulations: Float64Array,
      root: IAutoMoviePose["root"],
    ) => IAutoMovieResolvedBone[];

    /*
     * The demanded bones by their fixed index.
     */
    map: (
      articulations: Float64Array,
      root: IAutoMoviePose["root"],
    ) => IAutoMovieResolvedBones;
  }
}
