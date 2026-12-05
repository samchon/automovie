import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import type { IPreparedPoseDemand } from "../kinematics/forward-kinematics/IPreparedPoseDemand";
import type { IPreparedRigJoint } from "../kinematics/forward-kinematics/IPreparedRigJoint";
import type { IPreparedSkeletonRig } from "../kinematics/forward-kinematics/IPreparedSkeletonRig";
import type { IPoseFrames } from "../kinematics/forward-kinematics/IPoseFrames";
import { prepareAdmitPreparedJoints } from "../kinematics/forward-kinematics/prepareAdmitPreparedJoints";
import { prepareComposePreparedPose } from "../kinematics/forward-kinematics/prepareComposePreparedPose";
import { preparePoseDemand } from "../kinematics/forward-kinematics/preparePoseDemand";
import type { IPoseFrameReaders } from "../kinematics/forward-kinematics/IPoseFrameReaders";
import { prepareReadPoseFrameBones } from "../kinematics/forward-kinematics/prepareReadPoseFrameBones";

/**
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
  const baseFrames: IPoseFrames = prepareComposePreparedPose(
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

  const articulations: Float64Array = baseline.slice();
  const work: IPoseFrames = {
    local: baseFrames.local.slice(),
    rotation: baseFrames.rotation.slice(),
    position: baseFrames.position.slice(),
  };
  const read: IPoseFrameReaders =
    prepareReadPoseFrameBones(rig, demand);
  const needed: readonly boolean[] | undefined = demand.needed;
  let schedule: IEditSchedule | undefined;
  let reusable: IAutoMovieQuaternion[] | undefined;

  function bind(edits: readonly IEditBinding[]): IEditSchedule {
    const writes: Map<number, IEditWrite> = new Map();
    for (const [index, { joint, demanded }] of edits.entries())
      if (demanded) writes.set(joint.row, { joint, index });

    const affected: number[] = [];
    const starts: number[] = [...writes.keys()].sort(
      (left: number, right: number): number => left - right,
    );
    let end: number = 0;
    for (const row of starts) {
      const start: number = ordinalAt[row]!;
      if (start < end) continue;
      end = ordinalAt[row + rig.tables.spans[row]!]!;
      for (let at: number = start; at < end; ++at) affected.push(rows[at]!);
    }
    return {
      edits,
      writes: [...writes.values()],
      affected,
      compose:
        writes.size === 0
          ? undefined
          : prepareComposePreparedPose(rig, affected, work),
    };
  }

  function resolve<T>(
    edits: readonly IAutoMovieJointPose[],
    project: (frames: IPoseFrames) => T,
  ): T {
    const prior: IEditSchedule | undefined = schedule;
    const admitted: IAutoMovieQuaternion[] = reusable ?? [];
    reusable = undefined;
    try {
      // An accessor can enter this reader again. Each admission holds its own
      // live values and finishes before any candidate writes the frame buffers.
      let changed: IEditBinding[] | undefined;
      let index: number = 0;
      for (const record of edits) {
        const bone: AutoMovieHumanoidBone = record.bone;
        let binding: IEditBinding | undefined = prior?.edits[index];
        if (binding === undefined || binding.bone !== bone) {
          const joint: IPreparedRigJoint =
            rig.joints[AutoMovieEngineBoneIndex[bone]] ?? rig.unnamed;
          binding = {
            bone,
            joint,
            demanded:
              joint.row >= 0 &&
              (needed === undefined || needed[joint.row] === true),
          };
          changed ??= prior?.edits.slice(0, index) ?? [];
        }
        changed?.push(binding);
        const { joint, demanded }: IEditBinding = binding;
        const { flexion, abduction, twist }: IAutoMovieJointPose = record;
        // A pruned edit is read but never converted.
        if (demanded) admitted[index] = joint.admit(flexion, abduction, twist);
        ++index;
      }
      if (index === 0) return project(baseFrames);

      // Repeated layouts reuse their ordered writes and merged subtree rows.
      // A shorter layout binds just the records this candidate supplied.
      const current: IEditSchedule =
        changed === undefined && prior?.edits.length === index
          ? prior
          : bind(changed ?? prior!.edits.slice(0, index));
      schedule = current;
      if (current.compose === undefined) return project(baseFrames);

      try {
        for (const { joint, index } of current.writes)
          joint.write(articulations, admitted[index]!);
        return project(current.compose(articulations, root));
      } finally {
        for (const row of current.affected) {
          restoreRow(baseFrames.local, work.local, row, 4);
          restoreRow(baseFrames.rotation, work.rotation, row, 4);
          restoreRow(baseFrames.position, work.position, row, 3);
        }
        for (const { joint } of current.writes)
          restoreRow(baseline, articulations, joint.row, 4);
      }
    } finally {
      admitted.length = 0;
      reusable = admitted;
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

interface IEditBinding {
  readonly bone: AutoMovieHumanoidBone;
  readonly joint: IPreparedRigJoint;
  readonly demanded: boolean;
}

interface IEditWrite {
  readonly joint: IPreparedRigJoint;
  readonly index: number;
}

interface IEditSchedule {
  readonly edits: readonly IEditBinding[];
  readonly writes: readonly IEditWrite[];
  readonly affected: readonly number[];
  readonly compose: ReturnType<typeof prepareComposePreparedPose> | undefined;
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
