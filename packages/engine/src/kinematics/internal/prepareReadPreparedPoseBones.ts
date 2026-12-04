import type {
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { composePoseFrames } from "./composePoseFrames";
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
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
  /** Admit and compose a fixed public demand with its own numeric workspace. */
  export function pose(
    rig: IPreparedSkeletonRig,
    demand: IPreparedPoseDemand,
  ): Pick<IAutoMovieSkeletonPoseResolution.IBoneDemand, "resolve" | "map"> {
    const selection: composePoseFrames.ISelection | undefined =
      demand.closure === undefined
        ? undefined
        : composePoseFrames.select(rig.tables, demand.closure);
    const tables: composePoseFrames.ICompositionTables =
      selection?.tables ?? rig.tables;
    const admit: ReturnType<typeof prepareAdmitPreparedJoints> =
      prepareAdmitPreparedJoints(rig, demand.closure);
    const compose: ReturnType<typeof composePoseFrames.prepareComposePoseFrames> =
      composePoseFrames.prepareComposePoseFrames(tables);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    const origin: IAutoMovieVector3 = AutoMovieEngineVector3.create();
    const read: IFrameReaders = frames(rig, demand, selection);
    const work: composePoseFrames.IFrames = composePoseFrames.frames(tables.count);
    let workspace: Float64Array | undefined = new Float64Array(
      4 * tables.count,
    );

    function resolve<T>(
      pose: IAutoMoviePose,
      project: (frames: composePoseFrames.IFrames) => T,
    ): T {
      // A nested read needs its own articulations and frames until this read
      // finishes projecting its result.
      const into: Float64Array | undefined = workspace;
      workspace = undefined;
      try {
        const articulations: Float64Array = admit(pose.joints, into);
        const root: IAutoMoviePose["root"] = pose.root;
        return project(
          compose(
            articulations,
            root?.rotation ?? rotation,
            root?.translation ?? origin,
            into === undefined ? undefined : work,
          ),
        );
      } finally {
        workspace = into;
      }
    }
    return {
      resolve: (pose: IAutoMoviePose): IAutoMovieResolvedBone[] =>
        resolve(pose, read.list),
      map: (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
        resolve(pose, read.map),
    };
  }

  /** Project a frame buffer to the demanded bones as fresh public records. */
  export function frames(
    rig: IPreparedSkeletonRig,
    demand: IPreparedPoseDemand,
    selection?: composePoseFrames.ISelection,
  ): IFrameReaders {
    const bone: ReturnType<typeof composePoseFrames.prepareBone> =
      composePoseFrames.prepareBone(
        selection?.tables.names ?? rig.tables.names,
      );
    const slots: readonly number[] =
      selection === undefined
        ? demand.rows
        : demand.rows.map((row: number): number => selection.slots[row]!);
    return {
      list: (frames: composePoseFrames.IFrames): IAutoMovieResolvedBone[] =>
        slots.map((slot: number): IAutoMovieResolvedBone => bone(frames, slot)),
      map: (frames: composePoseFrames.IFrames): IAutoMovieResolvedBones => {
        const bones: (IAutoMovieResolvedBone | undefined)[] = [];
        for (let index: number = 0; index < slots.length; ++index)
          bones[rig.bones[demand.rows[index]!]!] = bone(frames, slots[index]!);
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
