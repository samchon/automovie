import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import type { IPoseCompositionTables } from "./IPoseCompositionTables";
import type { IPoseFrameReaders } from "./IPoseFrameReaders";
import type { IPoseFrameSelection } from "./IPoseFrameSelection";
import type { IPoseFrames } from "./IPoseFrames";
import type { IPoseTupleJoint as ITupleJoint } from "./IPoseTupleJoint";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedRigJoint } from "./IPreparedRigJoint";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { createIdentityArticulations } from "./createIdentityArticulations";
import { createPoseFrames } from "./createPoseFrames";
import { prepareComposePoseFrames } from "./prepareComposePoseFrames";
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareReadPoseFrameBones } from "./prepareReadPoseFrameBones";
import { prepareWriteArticulation } from "./prepareWriteArticulation";
import { selectPoseFrameTables } from "./selectPoseFrameTables";

/**
 * Capture tuple articulations before the query supplies the root.
 *
 * Bind the demand's ancestor closure to consecutive slots once, as ozz's
 * `LocalToModelJob` bounds recomposition to a parent-first range
 * (guillaumeblanc/ozz-animation 744eb9d,
 * `src/animation/runtime/local_to_model_job.cc:57-93`). Each tuple then copies
 * and composes only closure rows, and each joint's admission is decided at
 * preparation.
 *
 * Checks run in authored order. A joint outside the closure is never converted.
 * The first refusal surfaces when the caller reads the captured pose.
 */
export function preparePoseTuples(
  rig: IPreparedSkeletonRig,
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieSkeletonPoseResolution.ITupleReader {
  const demand: IPreparedPoseDemand = preparePoseDemand(rig, requested);
  const selection: IPoseFrameSelection | undefined =
    demand.closure === undefined
      ? undefined
      : selectPoseFrameTables(rig.tables, demand.closure);
  const tables: IPoseCompositionTables = selection?.tables ?? rig.tables;
  const identities: Float64Array = createIdentityArticulations(tables.count);
  const compose: ReturnType<typeof prepareComposePoseFrames> =
    prepareComposePoseFrames(tables);
  const read: IPoseFrameReaders = prepareReadPoseFrameBones(
    rig,
    demand,
    selection,
  );

  // Without names every joint is converted, an unreached one too.
  const discard: IPreparedRigJoint["write"] = prepareWriteArticulation(-1);
  // A hole keeps the unnamed fallback; null marks a pruned named joint.
  const joints: (ITupleJoint | null)[] = rig.joints.map(
    (joint: IPreparedRigJoint): ITupleJoint | null => {
      if (requested === undefined) return joint;
      if (joint.row < 0) return null;
      if (selection === undefined) return joint;
      if (demand.needed![joint.row] !== true) return null;
      return {
        admit: joint.admit,
        write: prepareWriteArticulation(selection.slots[joint.row]!),
      };
    },
  );
  const unnamed: ITupleJoint | undefined =
    requested === undefined
      ? { admit: rig.unnamed.admit, write: discard }
      : undefined;

  const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let workspace: IPoseFrames | undefined = createPoseFrames(tables.count);

  return (
    tuples: IAutoMovieSkeletonPoseResolution.IJoints,
  ): IAutoMovieSkeletonPoseResolution.ITupleRead => {
    const rows: Float64Array = identities.slice();
    try {
      for (const [bone, tuple] of Object.entries(tuples)) {
        const index: number | undefined =
          BONE_INDEX[bone as AutoMovieHumanoidBone];
        const bound: ITupleJoint | null | undefined =
          typeof index === "number" ? joints[index] : undefined;
        const joint: ITupleJoint | undefined =
          bound === undefined ? unnamed : (bound ?? undefined);
        if (joint !== undefined)
          joint.write(rows, joint.admit(tuple![0], tuple![1], tuple![2]));
      }
    } catch (refusal: unknown) {
      // A joint's refusal is given where its pose is read.
      return (): never => {
        throw refusal;
      };
    }
    return (pose: Omit<IAutoMoviePose, "joints">): IAutoMovieResolvedBones => {
      // A nested read composes into its own frames until this read finishes
      // projecting its fresh records.
      const into: IPoseFrames | undefined = workspace;
      workspace = undefined;
      try {
        const root: IAutoMoviePose["root"] = pose.root;
        return read.map(
          compose(
            rows,
            root?.rotation ?? rotation,
            root?.translation ?? origin,
            into,
          ),
        );
      } finally {
        workspace = into;
      }
    };
  };
}
