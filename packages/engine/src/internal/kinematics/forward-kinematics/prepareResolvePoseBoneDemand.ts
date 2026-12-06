import type {
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../../rotation/quaternion/identity";
import { create } from "../../vectors/vector3/create";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import type { IPoseCompositionTables } from "./IPoseCompositionTables";
import type { IPoseFrameSelection } from "./IPoseFrameSelection";
import type { IPoseFrames } from "./IPoseFrames";
import { createPoseFrames } from "./createPoseFrames";
import { prepareComposePoseFrames } from "./prepareComposePoseFrames";
import { selectPoseFrameTables } from "./selectPoseFrameTables";
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
import { prepareReadPoseFrameBones } from "./prepareReadPoseFrameBones";
import type { IPoseFrameReaders } from "./IPoseFrameReaders";

/** Admit and compose a fixed public demand with its own numeric workspace. */
export function prepareResolvePoseBoneDemand(
  rig: IPreparedSkeletonRig,
  demand: IPreparedPoseDemand,
): Pick<IAutoMovieSkeletonPoseResolution.IBoneDemand, "resolve" | "map"> {
  const selection: IPoseFrameSelection | undefined =
    demand.closure === undefined
      ? undefined
      : selectPoseFrameTables(rig.tables, demand.closure);
  const tables: IPoseCompositionTables = selection?.tables ?? rig.tables;
  const admit: ReturnType<typeof prepareAdmitPreparedJoints> =
    prepareAdmitPreparedJoints(rig, demand.closure);
  const compose: ReturnType<typeof prepareComposePoseFrames> =
    prepareComposePoseFrames(tables);
  const rotation: IAutoMovieQuaternion = identity();
  const origin: IAutoMovieVector3 = create();
  const read: IPoseFrameReaders = prepareReadPoseFrameBones(
    rig,
    demand,
    selection,
  );
  const work: IPoseFrames = createPoseFrames(tables.count);
  let workspace: Float64Array | undefined = new Float64Array(4 * tables.count);

  return {
    resolve: (pose: IAutoMoviePose): IAutoMovieResolvedBone[] => {
      // A nested read needs its own articulations and frames until this read
      // finishes projecting its result.
      const into: Float64Array | undefined = workspace;
      workspace = undefined;
      try {
        const articulations: Float64Array = admit(pose.joints, into);
        const root: IAutoMoviePose["root"] = pose.root;
        return read.list(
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
    },
    map: (pose: IAutoMoviePose): IAutoMovieResolvedBones => {
      const into: Float64Array | undefined = workspace;
      workspace = undefined;
      try {
        const articulations: Float64Array = admit(pose.joints, into);
        const root: IAutoMoviePose["root"] = pose.root;
        return read.map(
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
    },
  };
}
