import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../operations/AutoMovieGeometrySkeletonBonesOperations";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPoseFrameReaders } from "../kinematics/forward-kinematics/IPoseFrameReaders";
type IPoseFrames = SharedKinematics.IPoseFrames;
import type { IPreparedPoseDemand } from "../kinematics/forward-kinematics/IPreparedPoseDemand";
type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;
import type { IPreparedSkeletonRig } from "../kinematics/forward-kinematics/IPreparedSkeletonRig";
const createIdentityArticulations = SharedKinematics.createIdentityArticulations;
import { prepareComposePreparedPose } from "../kinematics/forward-kinematics/prepareComposePreparedPose";
import { preparePoseDemand } from "../kinematics/forward-kinematics/preparePoseDemand";
import { prepareReadPoseFrameBones } from "../kinematics/forward-kinematics/prepareReadPoseFrameBones";

import type { IEditBinding } from "./IEditBinding";
import type { IEditSchedule } from "./IEditSchedule";
import type { IEditWrite } from "./IEditWrite";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

const IDENTITY_CACHE: Map<number, Float64Array> = new Map();

/**
 * Admit the fixed source once and recompose edited subtrees under their fixed
 * parents, as in ozz-animation 744eb9d `LocalToModelJob::Run` (MIT).
 */
export function preparePoseOverlay(
  rig: IPreparedSkeletonRig,
  source: IAutoMoviePose,
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieSkeletonPoseResolution.IOverlayReader {
  const demand: IPreparedPoseDemand = preparePoseDemand(rig, requested);
  const needed: readonly boolean[] | undefined = demand.needed;
  const baseline: Float64Array = identityBaseline(rig.tables.count).slice();
  const rigJoints: readonly IPreparedRigJoint[] = rig.joints;
  const sourceJoints: readonly IAutoMovieJointPose[] = source.joints;
  for (let i: number = 0; i < sourceJoints.length; ++i) {
    const joint: IAutoMovieJointPose = sourceJoints[i]!;
    const bone: number = BONE_INDEX[joint.bone];
    const { flexion, abduction, twist }: IAutoMovieJointPose = joint;
    const rigJoint: IPreparedRigJoint | undefined = rigJoints[bone];
    if (rigJoint !== undefined) {
      const row: number = rigJoint.row;
      if (row >= 0 && (needed === undefined || needed[row] === true))
        rigJoint.admitInto(baseline, 4 * row, flexion, abduction, twist);
    }
  }
  const root: IAutoMoviePose["root"] =
    source.root === null
      ? null
      : {
          ...source.root,
          translation: { ...source.root.translation },
          rotation: { ...source.root.rotation },
        };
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
  const baseLocal: Float64Array = baseFrames.local;
  const baseRotation: Float64Array = baseFrames.rotation;
  const basePosition: Float64Array = baseFrames.position;
  const workLocal: Float64Array = baseLocal.slice();
  const workRotation: Float64Array = baseRotation.slice();
  const workPosition: Float64Array = basePosition.slice();
  const work: IPoseFrames = {
    local: workLocal,
    rotation: workRotation,
    position: workPosition,
  };
  const read: IPoseFrameReaders =
    prepareReadPoseFrameBones(rig, demand);
  let schedule: IEditSchedule | undefined;
  let reusable: Float64Array | undefined = new Float64Array(64);

  function bind(edits: readonly IEditBinding[]): IEditSchedule {
    const writes: Map<number, IEditWrite> = new Map();
    for (let index: number = 0; index < edits.length; ++index) {
      const { joint, demanded }: IEditBinding = edits[index]!;
      if (demanded) writes.set(joint.row, { joint, index });
    }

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
    const writeList: IEditWrite[] = [...writes.values()];
    const writeSrc: Int32Array = new Int32Array(writeList.length);
    const writeDst: Int32Array = new Int32Array(writeList.length);
    for (let i: number = 0; i < writeList.length; ++i) {
      const entry: IEditWrite = writeList[i]!;
      writeSrc[i] = 4 * entry.index;
      writeDst[i] = 4 * entry.joint.row;
    }
    const affectedRows: Int32Array = Int32Array.from(affected);
    return {
      edits,
      writes: writeList,
      affected,
      writeSrc,
      writeDst,
      affectedRows,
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
    const editCount: number = edits.length;
    const neededLength: number = 4 * editCount;
    let admitted: Float64Array;
    if (reusable !== undefined && reusable.length >= neededLength) {
      admitted = reusable;
      reusable = undefined;
    } else {
      if (reusable !== undefined) reusable = undefined;
      admitted = new Float64Array(Math.max(64, neededLength));
    }
    try {
      // An accessor can enter this reader again. Each admission holds its own
      // live values and finishes before any candidate writes the frame buffers.
      let changed: IEditBinding[] | undefined;
      const priorEdits: readonly IEditBinding[] | undefined = prior?.edits;
      for (let index: number = 0; index < editCount; ++index) {
        const record: IAutoMovieJointPose = edits[index]!;
        const bone: AutoMovieHumanoidBone = record.bone;
        let binding: IEditBinding | undefined = priorEdits?.[index];
        if (binding === undefined || binding.bone !== bone) {
          const joint: IPreparedRigJoint =
            rigJoints[BONE_INDEX[bone]] ?? rig.unnamed;
          binding = {
            bone,
            joint,
            demanded:
              joint.row >= 0 &&
              (needed === undefined || needed[joint.row] === true),
          };
          changed ??= priorEdits?.slice(0, index) ?? [];
        }
        changed?.push(binding);
        const { joint, demanded }: IEditBinding = binding;
        const { flexion, abduction, twist }: IAutoMovieJointPose = record;
        // A pruned edit is read but never converted.
        if (demanded)
          joint.admitInto(admitted, 4 * index, flexion, abduction, twist);
      }
      if (editCount === 0) return project(baseFrames);

      // Repeated layouts reuse their ordered writes and merged subtree rows.
      // A shorter layout binds just the records this candidate supplied.
      const current: IEditSchedule =
        changed === undefined && priorEdits?.length === editCount
          ? prior!
          : bind(changed ?? priorEdits!.slice(0, editCount));
      schedule = current;
      if (current.compose === undefined) return project(baseFrames);

      const { writeSrc, writeDst, affectedRows }: IEditSchedule = current;
      const writeCount: number = writeDst.length;
      const affectedCount: number = affectedRows.length;
      try {
        for (let i: number = 0; i < writeCount; ++i) {
          const src: number = writeSrc[i]!;
          const dst: number = writeDst[i]!;
          articulations[dst] = admitted[src]!;
          articulations[dst + 1] = admitted[src + 1]!;
          articulations[dst + 2] = admitted[src + 2]!;
          articulations[dst + 3] = admitted[src + 3]!;
        }
        return project(current.compose(articulations, root));
      } finally {
        for (let i: number = 0; i < affectedCount; ++i) {
          const row: number = affectedRows[i]!;
          const q: number = 4 * row;
          workLocal[q] = baseLocal[q]!;
          workLocal[q + 1] = baseLocal[q + 1]!;
          workLocal[q + 2] = baseLocal[q + 2]!;
          workLocal[q + 3] = baseLocal[q + 3]!;
          workRotation[q] = baseRotation[q]!;
          workRotation[q + 1] = baseRotation[q + 1]!;
          workRotation[q + 2] = baseRotation[q + 2]!;
          workRotation[q + 3] = baseRotation[q + 3]!;
          const v: number = 3 * row;
          workPosition[v] = basePosition[v]!;
          workPosition[v + 1] = basePosition[v + 1]!;
          workPosition[v + 2] = basePosition[v + 2]!;
        }
        for (let i: number = 0; i < writeCount; ++i) {
          const dst: number = writeDst[i]!;
          articulations[dst] = baseline[dst]!;
          articulations[dst + 1] = baseline[dst + 1]!;
          articulations[dst + 2] = baseline[dst + 2]!;
          articulations[dst + 3] = baseline[dst + 3]!;
        }
      }
    } finally {
      if (reusable === undefined || admitted.length >= reusable.length)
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

function identityBaseline(count: number): Float64Array {
  let cached: Float64Array | undefined = IDENTITY_CACHE.get(count);
  if (cached === undefined) {
    cached = createIdentityArticulations(count);
    IDENTITY_CACHE.set(count, cached);
  }
  return cached;
}
