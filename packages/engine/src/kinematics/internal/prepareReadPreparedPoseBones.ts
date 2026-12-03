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
  const read: prepareReadPreparedPoseBones.IFrameReaders =
    prepareReadPreparedPoseBones.frames(rig, demand);
  return {
    list: (
      articulations: Float64Array,
      root: IAutoMoviePose["root"],
    ): IAutoMovieResolvedBone[] => read.list(compose(articulations, root)),
    map: (
      articulations: Float64Array,
      root: IAutoMoviePose["root"],
    ): IAutoMovieResolvedBones => read.map(compose(articulations, root)),
  };
}

/*
 * The readers of a prepared demand.
 */
export namespace prepareReadPreparedPoseBones {
  /** Project a frame buffer to the demanded bones as fresh public records. */
  export function frames(
    rig: IPreparedSkeletonRig,
    demand: IPreparedPoseDemand,
  ): IFrameReaders {
    const bone: ReturnType<typeof composePoseFrames.prepareBone> =
      composePoseFrames.prepareBone(rig.tables.names);
    return {
      list: (frames: composePoseFrames.IFrames): IAutoMovieResolvedBone[] =>
        demand.rows.map(
          (row: number): IAutoMovieResolvedBone => bone(frames, row),
        ),
      map: (frames: composePoseFrames.IFrames): IAutoMovieResolvedBones => {
        const bones: (IAutoMovieResolvedBone | undefined)[] = [];
        for (const row of demand.rows) bones[rig.bones[row]!] = bone(frames, row);
        return bones;
      },
    };
  }

  /** The list and map projections of an already composed demand. */
  export interface IFrameReaders {
    list: (frames: composePoseFrames.IFrames) => IAutoMovieResolvedBone[];
    map: (frames: composePoseFrames.IFrames) => IAutoMovieResolvedBones;
  }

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
