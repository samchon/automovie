import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";

const ZERO = SharedKinematics.ZERO;
type IPoseFrames = SharedKinematics.IPoseFrames;
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedPoseReading } from "./IPreparedPoseReading";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
const createPoseFrames = SharedKinematics.createPoseFrames;
const prepareComposePoseFrames = SharedKinematics.prepareComposePoseFrames;
import { preparePoseBoneDemand } from "./preparePoseBoneDemand";
import { prepareReadPoseFrameBone } from "./prepareReadPoseFrameBone";

const identity = AutoMovieGeometryQuaternion.identity;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/**
 * Snapshot the complete authoring input once. Each request supplies the
 * consumed channels and composes only their shared ancestor closure.
 * A position needs its parent's frame but no rotation of its own. A rotation
 * needs only the ancestor rotations. Sibling demands share those ancestors.
 * The prepared rig has already validated the clinical bases.
 */
export function prepareReadPoseChannels(
  rig: IPreparedSkeletonRig,
): (pose: IAutoMoviePose) => IPreparedPoseReading {
  const count: number = rig.tables.count;
  const parents: Int32Array = rig.tables.parents;
  const rests: Float64Array = rig.tables.rests;
  const offsets: Float64Array = rig.tables.offsets;
  const names: readonly AutoMovieHumanoidBone[] = rig.tables.names;
  const ancestors: readonly Int32Array[] = Array.from(
    { length: count },
    (_: unknown, start: number): Int32Array => {
      let depth: number = 0;
      for (let at: number = start; at >= 0; at = parents[at]!) ++depth;
      const chain: Int32Array = new Int32Array(depth);
      for (
        let at: number = start, slot: number = depth - 1;
        at >= 0;
        at = parents[at]!
      )
        chain[slot--] = at;
      return chain;
    },
  );
  let far: Uint8Array | null = null;
  for (let index: number = 0; index < count; ++index) {
    const v: number = 3 * index;
    if (
      16 *
        Math.max(
          Math.abs(offsets[v]!),
          Math.abs(offsets[v + 1]!),
          Math.abs(offsets[v + 2]!),
        ) ===
      Infinity
    ) {
      if (far === null) far = new Uint8Array(count);
      far[index] = 1;
    }
  }
  const compose: ReturnType<typeof prepareComposePoseFrames> =
    prepareComposePoseFrames(rig.tables);
  const boneOf: (
    frames: IPoseFrames,
    index: number,
  ) => IAutoMovieResolvedBone = prepareReadPoseFrameBone(names);
  const every: readonly number[] = preparePoseBoneDemand(rig);
  const neutral: IAutoMovieQuaternion = identity();
  const rigRows: Int32Array = rig.rows;
  const rigBones: Int32Array = rig.bones;
  const rigJoints: IPreparedSkeletonRig["joints"] = rig.joints;
  // Re-entrancy-guarded overwritten scratch workspaces: never returned or
  // aliased; nested calls allocate their own fresh buffer.
  let workFrames: IPoseFrames | undefined = createPoseFrames(count);
  let articScratch: Float64Array | undefined = new Float64Array(4);

  function checkRow(index: number): number {
    if (!Number.isInteger(index) || index < 0 || index >= count)
      throw new RangeError(`A reading has no bone row ${index}`);
    return index;
  }

  function articulateRow(
    local: Float64Array,
    output: Float64Array,
    outputAt: number,
    row: number,
  ): void {
    const q: number = 4 * row;
    const flags: number = local[q + 3]!;
    if (flags === 0) {
      output[outputAt] = 0;
      output[outputAt + 1] = 0;
      output[outputAt + 2] = 0;
      output[outputAt + 3] = 1;
    } else {
      rigJoints[rigBones[row]!]!.admitInto(
        output,
        outputAt,
        (flags & 1) === 0 ? local[q]! : null,
        (flags & 2) === 0 ? local[q + 1]! : null,
        (flags & 4) === 0 ? local[q + 2]! : null,
      );
    }
  }

  return (pose: IAutoMoviePose): IPreparedPoseReading => {
    // Each row holds the last authored tuple and its presence flags.
    // A null axis is not clinical zero in a nonzero rest frame.
    const local: Float64Array = new Float64Array(4 * count);
    const joints: readonly IAutoMovieJointPose[] = pose.joints;
    for (let i: number = 0; i < joints.length; ++i) {
      const joint: IAutoMovieJointPose = joints[i]!;
      const row: number = rigRows[BONE_INDEX[joint.bone]] ?? -1;
      if (row < 0) continue;
      const q: number = 4 * row;
      const flexion: number | null = joint.flexion;
      const abduction: number | null = joint.abduction;
      const twist: number | null = joint.twist;
      local[q] = flexion === null ? 0 : flexion;
      local[q + 1] = abduction === null ? 0 : abduction;
      local[q + 2] = twist === null ? 0 : twist;
      local[q + 3] =
        8 |
        (flexion === null ? 1 : 0) |
        (abduction === null ? 2 : 0) |
        (twist === null ? 4 : 0);
    }
    const root: IAutoMoviePose["root"] = pose.root;
    const turn: IAutoMovieQuaternion = root?.rotation ?? neutral;
    const shift: IAutoMovieVector3 = root?.translation ?? ZERO;
    const rootX: number = turn.x;
    const rootY: number = turn.y;
    const rootZ: number = turn.z;
    const rootW: number = turn.w;
    const originX: number = shift.x;
    const originY: number = shift.y;
    const originZ: number = shift.z;
    const basis: IAutoMovieQuaternion = {
      x: rootX,
      y: rootY,
      z: rootZ,
      w: rootW,
    };
    const origin: IAutoMovieVector3 = { x: originX, y: originY, z: originZ };

    // A single-channel request walks only its precomputed ancestor chain using
    // per-call local scalars; a prepared set overwrites the checked-out scratch
    // frame buffer and copies scalars into fresh output records.
    function select(demand?: IPreparedPoseDemand): IAutoMovieResolvedBones {
      const borrowed: IPoseFrames | undefined = workFrames;
      workFrames = undefined;
      const frames: IPoseFrames = borrowed ?? createPoseFrames(count);
      try {
        const output: Float64Array = frames.local;
        if (demand?.closure !== undefined) {
          const closure: readonly number[] = demand.closure;
          for (let i: number = 0; i < closure.length; ++i) {
            const r: number = closure[i]!;
            articulateRow(local, output, 4 * r, r);
          }
          compose(output, basis, origin, frames, closure);
        } else {
          for (let r: number = 0; r < count; ++r)
            articulateRow(local, output, 4 * r, r);
          compose(output, basis, origin, frames);
        }
        const bones: (IAutoMovieResolvedBone | undefined)[] = [];
        for (const index of demand?.rows ?? every)
          bones[rigBones[index]!] = boneOf(frames, index);
        return bones;
      } finally {
        if (borrowed !== undefined) workFrames = borrowed;
      }
    }

    const reading: IPreparedPoseReading = {
      get owner(): IPreparedPoseReading {
        return reading;
      },
      rig,
      select,
      map: (): IAutoMovieResolvedBones => select(),
      index: (name: AutoMovieHumanoidBone): number =>
        rigRows[BONE_INDEX[name]] ?? -1,
      position: (index: number, into: IAutoMovieVector3): IAutoMovieVector3 => {
        const chain: Int32Array = ancestors[checkRow(index)]!;
        const borrowed: Float64Array | undefined = articScratch;
        articScratch = undefined;
        const artic: Float64Array = borrowed ?? new Float64Array(4);
        try {
          let px: number = rootX;
          let py: number = rootY;
          let pz: number = rootZ;
          let pw: number = rootW;
          let ox: number = originX;
          let oy: number = originY;
          let oz: number = originZ;
          const last: number = chain.length - 1;
          for (let step: number = 0; step <= last; ++step) {
            const row: number = chain[step]!;
            const v: number = 3 * row;
            const vx: number = offsets[v]!;
            const vy: number = offsets[v + 1]!;
            const vz: number = offsets[v + 2]!;
            const tx: number = 2 * (py * vz - pz * vy);
            const ty: number = 2 * (pz * vx - px * vz);
            const tz: number = 2 * (px * vy - py * vx);
            let rx: number = vx + pw * tx + (py * tz - pz * ty);
            let ry: number = vy + pw * ty + (pz * tx - px * tz);
            let rz: number = vz + pw * tz + (px * ty - py * tx);
            if (far !== null && far[row] === 1) {
              const rotated: IAutoMovieVector3 = rotateVector(
                { x: px, y: py, z: pz, w: pw },
                { x: vx, y: vy, z: vz },
              );
              rx = rotated.x;
              ry = rotated.y;
              rz = rotated.z;
            }
            ox += rx;
            oy += ry;
            oz += rz;
            if (step === last) break;
            articulateRow(local, artic, 0, row);
            const q: number = 4 * row;
            const ax: number = rests[q]!;
            const ay: number = rests[q + 1]!;
            const az: number = rests[q + 2]!;
            const aw: number = rests[q + 3]!;
            const bx: number = artic[0]!;
            const by: number = artic[1]!;
            const bz: number = artic[2]!;
            const bw: number = artic[3]!;
            const lx: number = aw * bx + ax * bw + ay * bz - az * by;
            const ly: number = aw * by - ax * bz + ay * bw + az * bx;
            const lz: number = aw * bz + ax * by - ay * bx + az * bw;
            const lw: number = aw * bw - ax * bx - ay * by - az * bz;
            const wx: number = pw * lx + px * lw + py * lz - pz * ly;
            const wy: number = pw * ly - px * lz + py * lw + pz * lx;
            const wz: number = pw * lz + px * ly - py * lx + pz * lw;
            const ww: number = pw * lw - px * lx - py * ly - pz * lz;
            px = wx;
            py = wy;
            pz = wz;
            pw = ww;
          }
          into.x = ox;
          into.y = oy;
          into.z = oz;
          return into;
        } finally {
          if (borrowed !== undefined) articScratch = borrowed;
        }
      },
      rotation: (
        index: number,
        into: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => {
        const chain: Int32Array = ancestors[checkRow(index)]!;
        const borrowed: Float64Array | undefined = articScratch;
        articScratch = undefined;
        const artic: Float64Array = borrowed ?? new Float64Array(4);
        try {
          let px: number = rootX;
          let py: number = rootY;
          let pz: number = rootZ;
          let pw: number = rootW;
          for (let step: number = 0; step < chain.length; ++step) {
            const row: number = chain[step]!;
            articulateRow(local, artic, 0, row);
            const q: number = 4 * row;
            const ax: number = rests[q]!;
            const ay: number = rests[q + 1]!;
            const az: number = rests[q + 2]!;
            const aw: number = rests[q + 3]!;
            const bx: number = artic[0]!;
            const by: number = artic[1]!;
            const bz: number = artic[2]!;
            const bw: number = artic[3]!;
            const lx: number = aw * bx + ax * bw + ay * bz - az * by;
            const ly: number = aw * by - ax * bz + ay * bw + az * bx;
            const lz: number = aw * bz + ax * by - ay * bx + az * bw;
            const lw: number = aw * bw - ax * bx - ay * by - az * bz;
            const wx: number = pw * lx + px * lw + py * lz - pz * ly;
            const wy: number = pw * ly - px * lz + py * lw + pz * lx;
            const wz: number = pw * lz + px * ly - py * lx + pz * lw;
            const ww: number = pw * lw - px * lx - py * ly - pz * lz;
            px = wx;
            py = wy;
            pz = wz;
            pw = ww;
          }
          into.x = px;
          into.y = py;
          into.z = pz;
          into.w = pw;
          return into;
        } finally {
          if (borrowed !== undefined) articScratch = borrowed;
        }
      },
      bone: (index: number): IAutoMovieResolvedBone => {
        const target: number = checkRow(index);
        const chain: Int32Array = ancestors[target]!;
        const borrowed: Float64Array | undefined = articScratch;
        articScratch = undefined;
        const artic: Float64Array = borrowed ?? new Float64Array(4);
        try {
          let px: number = rootX;
          let py: number = rootY;
          let pz: number = rootZ;
          let pw: number = rootW;
          let ox: number = originX;
          let oy: number = originY;
          let oz: number = originZ;
          let lx: number = 0;
          let ly: number = 0;
          let lz: number = 0;
          let lw: number = 1;
          for (let step: number = 0; step < chain.length; ++step) {
            const row: number = chain[step]!;
            const v: number = 3 * row;
            const vx: number = offsets[v]!;
            const vy: number = offsets[v + 1]!;
            const vz: number = offsets[v + 2]!;
            const tx: number = 2 * (py * vz - pz * vy);
            const ty: number = 2 * (pz * vx - px * vz);
            const tz: number = 2 * (px * vy - py * vx);
            let rx: number = vx + pw * tx + (py * tz - pz * ty);
            let ry: number = vy + pw * ty + (pz * tx - px * tz);
            let rz: number = vz + pw * tz + (px * ty - py * tx);
            if (far !== null && far[row] === 1) {
              const rotated: IAutoMovieVector3 = rotateVector(
                { x: px, y: py, z: pz, w: pw },
                { x: vx, y: vy, z: vz },
              );
              rx = rotated.x;
              ry = rotated.y;
              rz = rotated.z;
            }
            ox += rx;
            oy += ry;
            oz += rz;
            articulateRow(local, artic, 0, row);
            const q: number = 4 * row;
            const ax: number = rests[q]!;
            const ay: number = rests[q + 1]!;
            const az: number = rests[q + 2]!;
            const aw: number = rests[q + 3]!;
            const bx: number = artic[0]!;
            const by: number = artic[1]!;
            const bz: number = artic[2]!;
            const bw: number = artic[3]!;
            lx = aw * bx + ax * bw + ay * bz - az * by;
            ly = aw * by - ax * bz + ay * bw + az * bx;
            lz = aw * bz + ax * by - ay * bx + az * bw;
            lw = aw * bw - ax * bx - ay * by - az * bz;
            const wx: number = pw * lx + px * lw + py * lz - pz * ly;
            const wy: number = pw * ly - px * lz + py * lw + pz * lx;
            const wz: number = pw * lz + px * ly - py * lx + pz * lw;
            const ww: number = pw * lw - px * lx - py * ly - pz * lz;
            px = wx;
            py = wy;
            pz = wz;
            pw = ww;
          }
          return {
            bone: names[target]!,
            localRotation: { x: lx, y: ly, z: lz, w: lw },
            worldPosition: { x: ox, y: oy, z: oz },
            worldRotation: { x: px, y: py, z: pz, w: pw },
          };
        } finally {
          if (borrowed !== undefined) articScratch = borrowed;
        }
      },
    };
    return reading;
  };
}
