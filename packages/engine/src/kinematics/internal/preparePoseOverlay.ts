import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import type { composePoseFrames } from "./composePoseFrames";
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
import { prepareComposePreparedPose } from "./prepareComposePreparedPose";
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareReadPreparedPoseBones } from "./prepareReadPreparedPoseBones";

/*
 * Admit the fixed source once and recompose edited subtrees under their fixed
 * parents, as in ozz-animation 744eb9d `LocalToModelJob::Run` (MIT).
 */
export function preparePoseOverlay(
  rig: IPreparedSkeletonRig,
  source: IAutoMoviePose,
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieSkeletonPoseResolution.IOverlayReader {
  const baseline: Float64Array = prepareAdmitPreparedJoints(rig)(source.joints);
  const root: IAutoMoviePose["root"] =
    source.root === null
      ? null
      : {
          ...source.root,
          translation: { ...source.root.translation },
          rotation: { ...source.root.rotation },
        };
  const demand: IPreparedPoseDemand = preparePoseDemand(rig, requested);
  const baseFrames: composePoseFrames.IFrames = prepareComposePreparedPose(
    rig,
    demand.closure,
  )(baseline, root);
  const rows: readonly number[] = demand.closure ?? demand.rows;
  const ordinalAt: Int32Array = new Int32Array(rig.tables.count + 1);
  let ordinal: number = 0;
  for (let row: number = 0; row < ordinalAt.length; ++row) {
    ordinalAt[row] = ordinal;
    if (rows[ordinal] === row) ++ordinal;
  }

  const affected: number[] = [];
  const articulations: Float64Array = baseline.slice();
  const work: composePoseFrames.IFrames = {
    local: baseFrames.local.slice(),
    rotation: baseFrames.rotation.slice(),
    position: baseFrames.position.slice(),
  };
  const compose: ReturnType<typeof prepareComposePreparedPose> =
    prepareComposePreparedPose(rig, affected, work);
  const read: prepareReadPreparedPoseBones.IFrameReaders =
    prepareReadPreparedPoseBones.frames(rig, demand);
  const needed: readonly boolean[] | undefined = demand.needed;

  function resolve<T>(
    edits: readonly IAutoMovieJointPose[],
    project: (frames: composePoseFrames.IFrames) => T,
  ): T {
    // Admit every record in order before borrowing the workspace. An edit's
    // accessor can enter this reader again, or its admission can refuse.
    const admitted: Map<number, IAdmittedEdit> = new Map();
    for (const record of edits) {
      const joint: IPreparedSkeletonRig.IJoint =
        rig.joints[AutoMovieEngineBoneIndex[record.bone]] ?? rig.unnamed;
      const { flexion, abduction, twist }: IAutoMovieJointPose = record;
      if (joint.row < 0 || (needed !== undefined && needed[joint.row] !== true))
        joint.check(flexion, abduction, twist);
      else
        admitted.set(joint.row, {
          joint,
          articulation: joint.admit(flexion, abduction, twist),
        });
    }
    if (admitted.size === 0) return project(baseFrames);

    const starts: number[] = [...admitted.keys()].sort(
      (left: number, right: number): number => left - right,
    );
    try {
      for (const { joint, articulation } of admitted.values())
        joint.write(articulations, articulation);
      let end: number = 0;
      for (const row of starts) {
        const start: number = ordinalAt[row]!;
        if (start < end) continue;
        end = ordinalAt[row + rig.tables.spans[row]!]!;
        for (let at: number = start; at < end; ++at) affected.push(rows[at]!);
      }
      return project(compose(articulations, root));
    } finally {
      for (const row of affected) {
        restoreRow(baseFrames.local, work.local, row, 4);
        restoreRow(baseFrames.rotation, work.rotation, row, 4);
        restoreRow(baseFrames.position, work.position, row, 3);
      }
      for (const row of starts) restoreRow(baseline, articulations, row, 4);
      affected.length = 0;
    }
  }
  return {
    resolve: (
      edits: readonly IAutoMovieJointPose[],
    ): IAutoMovieResolvedBone[] => resolve(edits, read.list),
    resolveMap: (
      edits: readonly IAutoMovieJointPose[],
    ): IAutoMovieResolvedBones => resolve(edits, read.map),
  };
}

/** A live edit staged independently of the frame workspace. */
interface IAdmittedEdit {
  joint: IPreparedSkeletonRig.IJoint;
  articulation: IAutoMovieQuaternion;
}

/** Restore only the components overwritten by a candidate. */
function restoreRow(
  source: Float64Array,
  target: Float64Array,
  row: number,
  width: number,
): void {
  const start: number = row * width;
  const end: number = start + width;
  for (let index: number = start; index < end; ++index)
    target[index] = source[index]!;
}
