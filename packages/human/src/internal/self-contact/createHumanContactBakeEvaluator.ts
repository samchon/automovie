import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkinning,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { listLinkParents } from "../skin-rig/listLinkParents";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";
import type { IHumanFoldedLimb } from "./IHumanFoldedLimb";
import { foldHumanLimbs } from "./foldHumanLimbs";
import { pressHumanLimb } from "./pressHumanLimb";

/**
 * Prepare the flesh of the limbs that a hinge folds together, for any of its angles.
 *
 * Both limbs are laid flat on the plane that halves the angle (`pressHumanLimb`). A point keeps the
 * clearance from that plane, or its place before it where it stands closer in the rest pose.
 * So the rest pose moves nothing, however the hinge is bent in it, and the shift grows from zero.
 */
export function createHumanContactBakeEvaluator(
  { positions, normals, indices, skin, carriers, vertexRegions, clearance, rig, jobs }: IHumanContactBakeContext,
): (jobIndex: number, angle: number) => IHumanContactSampleResult {
  const { poser, rest, place }: IHumanSkinPoser = prepareHumanSkinPoser(rig);
  const parents: ReadonlyMap<string, string | null> = listLinkParents(rig.rig);
  const mesh: IAutoMovieMesh = {
    positions: positions as unknown as number[],
    normals: normals as unknown as number[] | null,
    indices: indices as unknown as number[] | null,
    uvs: null,
    skin,
  };
  // One preparation owns all fold groups. Each pose skins both limbs
  // together, obtaining the inverse-shift inputs in the same blend.
  const pose: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
    AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, rest);
  const placed: Float64Array = new Float64Array(positions.length);
  const byName = new Map(rest.map(({ bone }, index) => [bone, index]));
  const placeAt = (
    bone: string,
    angle: number,
  ): readonly IAutoMovieResolvedBone[] =>
    place([{ coordinate: { of: bone, axis: "flexion" }, value: angle }]).bones;
  // Derive pure single-axis analytical hinges strictly from the rig's joint
  // and coupling declarations (never by probing sample angles). Any coupled,
  // loop-constrained, non-turn or multi-nonzero-axis joint falls back to `place()`.
  const fastHinges: Map<string, IFastHinge | null> = new Map();
  const childrenByBone: Map<string, number[]> = new Map();
  for (let i: number = 0; i < rest.length; ++i) {
    const p: string | null | undefined = parents.get(rest[i]!.bone);
    if (p !== undefined && p !== null) {
      let list: number[] | undefined = childrenByBone.get(p);
      if (list === undefined) {
        list = [];
        childrenByBone.set(p, list);
      }
      list.push(i);
    }
  }
  const hasLoopCoupling: boolean = poser.rig.couplings.some(
    (tie): boolean => tie.type === "loop",
  );
  const coupledCoords: Set<number> = new Set();
  if (!hasLoopCoupling) {
    for (let i: number = 0; i < poser.rig.coordinates.length; ++i) {
      const coord = poser.rig.coordinates[i]!;
      if (coord.by !== undefined && coord.by !== null) {
        coupledCoords.add(i);
        coupledCoords.add(coord.by.coordinate);
      }
    }
    for (const tie of poser.rig.couplings) {
      if (tie.type === "loop") continue;
      if (tie.type === "latch") {
        coupledCoords.add(tie.locked);
        coupledCoords.add(tie.by);
        continue;
      }
      if (tie.while)
        for (const term of tie.while) coupledCoords.add(term.coordinate);
      if (tie.type === "sum") {
        for (const idx of tie.coordinates) coupledCoords.add(idx);
        if (tie.times) for (const idx of tie.times) coupledCoords.add(idx);
      } else {
        coupledCoords.add(tie.follower);
        if (tie.type !== "swing") coupledCoords.add(tie.leader);
      }
    }
  }
  const coordIndexByKey: Map<string, number> = new Map();
  for (let i: number = 0; i < poser.rig.coordinates.length; ++i) {
    const c = poser.rig.coordinates[i]!;
    coordIndexByKey.set(`${c.of}:${c.axis ?? ""}`, i);
  }
  const jointByChild: Map<string, NonNullable<typeof rig.rig.joints>[number]> =
    new Map();
  for (const joint of rig.rig.joints ?? []) jointByChild.set(joint.child, joint);

  function deriveFastHinge(bone: string): IFastHinge | null {
    const existing: IFastHinge | null | undefined = fastHinges.get(bone);
    if (existing !== undefined) return existing;
    const flexionCoordIdx: number | undefined = coordIndexByKey.get(
      `${bone}:flexion`,
    );
    if (
      hasLoopCoupling ||
      flexionCoordIdx === undefined ||
      coupledCoords.has(flexionCoordIdx)
    ) {
      fastHinges.set(bone, null);
      return null;
    }
    const boneIdx: number | undefined = byName.get(bone);
    const joint = jointByChild.get(bone);
    if (
      boneIdx === undefined ||
      joint === undefined ||
      joint.id !== bone ||
      joint.motion.type !== "axes"
    ) {
      fastHinges.set(bone, null);
      return null;
    }
    const parentIdx: number | undefined = byName.get(joint.parent);
    if (parentIdx === undefined) {
      fastHinges.set(bone, null);
      return null;
    }
    const flexionPos: number = joint.motion.axes.findIndex(
      (a) => a.id === "flexion",
    );
    if (flexionPos < 0) {
      fastHinges.set(bone, null);
      return null;
    }
    const flexionAxis = joint.motion.axes[flexionPos]!;
    if (flexionAxis.motion !== "turn") {
      fastHinges.set(bone, null);
      return null;
    }
    // Every axis BEFORE `flexion` in `joint.motion.axes` must be at 0 in rest
    // so `R_world(angle) * R_world(rest)^-1 = axisAngle(R_0 * dir, angle - rest)`.
    // Axes AFTER `flexion` (e.g. forearm `twist`) cancel identically as long as
    // flexing `bone:flexion` does not couple to them (verified via `coupledCoords`).
    for (let ai: number = 0; ai < flexionPos; ++ai) {
      const prior = joint.motion.axes[ai]!;
      const v: number | undefined = poser.valueOf({ of: bone, axis: prior.id })?.(
        poser.rest,
      );
      if (v !== 0) {
        fastHinges.set(bone, null);
        return null;
      }
    }
    const restAngle: number | undefined = poser.valueOf({
      of: bone,
      axis: "flexion",
    })?.(poser.rest);
    if (restAngle === undefined) {
      fastHinges.set(bone, null);
      return null;
    }
    const dir: IAutoMovieVector3 = flexionAxis.direction;
    const dirLen: number = AutoMovieGeometryMath.hypot(dir.x, dir.y, dir.z);
    if (dirLen === 0) {
      fastHinges.set(bone, null);
      return null;
    }
    const restBone: IAutoMovieResolvedBone = rest[boneIdx]!;
    const jointWorldRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      rest[parentIdx]!.worldRotation,
      joint.frame.rotation,
    );
    const worldAxis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(jointWorldRot, {
      x: dir.x / dirLen,
      y: dir.y / dirLen,
      z: dir.z / dirLen,
    });
    const axLen: number = AutoMovieGeometryMath.hypot(worldAxis.x, worldAxis.y, worldAxis.z);
    if (axLen === 0) {
      fastHinges.set(bone, null);
      return null;
    }
    const subtreeSet: Set<number> = new Set([boneIdx]);
    const stack: number[] = [boneIdx];
    while (stack.length > 0) {
      const cur: number = stack.pop()!;
      const kids: number[] | undefined = childrenByBone.get(rest[cur]!.bone);
      if (kids === undefined) continue;
      for (let i: number = 0; i < kids.length; ++i) {
        const k: number = kids[i]!;
        if (!subtreeSet.has(k)) {
          subtreeSet.add(k);
          stack.push(k);
        }
      }
    }
    const hinge: IFastHinge = {
      restAngle,
      minAngle: flexionAxis.range?.least ?? -Infinity,
      maxAngle: flexionAxis.range?.most ?? Infinity,
      radPerDeg: Math.PI / 180,
      px: restBone.worldPosition.x,
      py: restBone.worldPosition.y,
      pz: restBone.worldPosition.z,
      ax: worldAxis.x / axLen,
      ay: worldAxis.y / axLen,
      az: worldAxis.z / axLen,
      subtree: Int32Array.from(subtreeSet),
    };
    fastHinges.set(bone, hinge);
    return hinge;
  }
  const bonesAt = (
    bone: string,
    angle: number,
  ): readonly IAutoMovieResolvedBone[] => {
    const fast: IFastHinge | null = deriveFastHinge(bone);
    if (fast !== null) return evalFastHinge(fast, rest, angle);
    return placeAt(bone, angle);
  };
  const farthest = new Map<string, { way: number; position: IAutoMovieResolvedBone["worldPosition"] }>();
  let indexed = false;
  const find = (
    bones: readonly IAutoMovieResolvedBone[],
    name: string,
  ): IAutoMovieResolvedBone => bones[byName.get(name)!]!;

  // A pair can share its stationary limb with several hinges. Index
  // membership on first motion and skin each required rest region once.
  type Limb = IHinge["limbs"][number];
  const regions = new Map<number, number[]>();
  const limbsByRegion = new Map<number, Limb>();
  function restLimb(region: number): Limb {
    const known = limbsByRegion.get(region);
    if (known) return known;
    const vertices = Int32Array.from(regions.get(region)!);
    regions.delete(region);
    pose(rest, placed, undefined, vertices);
    const points: Float64Array = new Float64Array(3 * vertices.length);
    for (let i: number = 0; i < vertices.length; ++i) {
      const src: number = 3 * vertices[i]!;
      const dst: number = 3 * i;
      points[dst] = placed[src]!;
      points[dst + 1] = placed[src + 1]!;
      points[dst + 2] = placed[src + 2]!;
    }
    const limb = { vertices, points };
    limbsByRegion.set(region, limb);
    return limb;
  }

  const hinges: (IHinge | undefined)[] = [];
  const hingeOf = (job: number): IHinge => (hinges[job] ??=
    prepareHinge(jobs[job]!));
  function prepareHinge(
    { bone, pair: [turned, other] }: IHumanContactBakeJob,
  ): IHinge {
    const open: IHinge["open"] = [
      find(rest, bone),
      find(rest, carriers[other]!),
    ];
    if (!indexed) {
      const moving = new Set(jobs.map((job) => job.bone));
      for (const { pair } of jobs)
        for (const member of pair) regions.set(member, []);
      for (let v = 0; v < vertexRegions.length; ++v) regions.get(vertexRegions[v]!)?.push(v);
      // Keep the first child at the greatest positive distance, in rest order.
      for (const { bone: child, worldPosition: position } of rest) {
        const parent = parents.get(child);
        if (parent === undefined || parent === null || !moving.has(parent)) continue;
        const at = find(rest, parent).worldPosition;
        const way = AutoMovieGeometrySolidVector.distance([position.x, position.y, position.z], [at.x, at.y, at.z]);
        if (way > (farthest.get(parent)?.way ?? 0)) farthest.set(parent, { way, position });
      }
      indexed = true;
    }
    const limbs: Limb[] = [restLimb(turned), restLimb(other)];
    const first: Int32Array = limbs[0]!.vertices;
    const second: Int32Array = limbs[1]!.vertices;
    const subset: Int32Array = new Int32Array(first.length + second.length);
    subset.set(first);
    subset.set(second, first.length);
    return { open, end: farthest.get(bone)?.position, limbs, subset };
  }

  // Reusable per-evaluator scratch buffers grown lazily to the largest limb.
  let scratchCount: number = 0;
  let staysBuf: Float64Array = new Float64Array(0);
  let posedBuf: Float64Array = new Float64Array(0);
  let movedVerts0: Int32Array = new Int32Array(0);
  let movedVerts1: Int32Array = new Int32Array(0);
  let movedShifts0: Float64Array = new Float64Array(0);
  let movedShifts1: Float64Array = new Float64Array(0);
  let movedMatricesBuf: Float64Array = new Float64Array(0);
  function ensureScratch(count: number): void {
    if (count <= scratchCount) return;
    scratchCount = count;
    staysBuf = new Float64Array(count);
    posedBuf = new Float64Array(3 * count);
    movedVerts0 = new Int32Array(count);
    movedVerts1 = new Int32Array(count);
    movedShifts0 = new Float64Array(3 * count);
    movedShifts1 = new Float64Array(3 * count);
    movedMatricesBuf = new Float64Array(2 * 9 * count);
  }

  return (jobIndex: number, angle: number): IHumanContactSampleResult => {
    const { bone, rest: still }: IHumanContactBakeJob = jobs[jobIndex]!;
    if (angle === still)
      return { vertices: new Int32Array(0), shifts: new Float64Array(0) };
    const { open, end, limbs, subset }: IHinge = hingeOf(jobIndex);
    const bones: readonly IAutoMovieResolvedBone[] = bonesAt(bone, angle);
    const folded: ReturnType<typeof foldHumanLimbs> = foldHumanLimbs(open, find(bones, bone), end);
    if (!folded)
      return { vertices: new Int32Array(0), shifts: new Float64Array(0) };
    const firstCount: number = limbs[0]!.vertices.length;
    ensureScratch(Math.max(firstCount, subset.length - firstCount));
    pose(bones, placed, undefined, subset, undefined, movedMatricesBuf.subarray(0, 9 * subset.length));
    let count0: number = 0;
    let count1: number = 0;
    for (let k: number = 0; k < limbs.length; ++k) {
      const { vertices, points }: Limb = limbs[k]!;
      const count: number = vertices.length;
      if (count === 0) continue;
      const limb: IHumanFoldedLimb = folded[k]!;
      const [jx, jy, jz]: AutoMovieVector3Tuple = limb.joint;
      const [rx, ry, rz]: AutoMovieVector3Tuple = limb.rest;
      const start: number = k === 0 ? 0 : firstCount;
      for (let i: number = 0; i < count; ++i) {
        const dst: number = 3 * i;
        const dist: number =
          (points[dst]! - jx) * rx +
          (points[dst + 1]! - jy) * ry +
          (points[dst + 2]! - jz) * rz;
        staysBuf[i] = dist < clearance ? dist : clearance;
        const src: number = 3 * vertices[i]!;
        posedBuf[dst] = placed[src]!;
        posedBuf[dst + 1] = placed[src + 1]!;
        posedBuf[dst + 2] = placed[src + 2]!;
      }
      const shifts: Float64Array | null = pressHumanLimb(
        posedBuf.subarray(0, 3 * count),
        limb,
        staysBuf.subarray(0, count),
        points,
      );
      if (!shifts) continue;
      const limbVerts: Int32Array = k === 0 ? movedVerts0 : movedVerts1;
      const limbShifts: Float64Array = k === 0 ? movedShifts0 : movedShifts1;
      let movedCount: number = 0;
      for (let i: number = 0; i < count; ++i) {
        const off: number = 3 * i;
        const sx: number = shifts[off]!;
        const sy: number = shifts[off + 1]!;
        const sz: number = shifts[off + 2]!;
        if (sx === 0 && sy === 0 && sz === 0) continue;
        limbVerts[movedCount] = vertices[i]!;
        unposeInto(movedMatricesBuf, 9 * (start + i), sx, sy, sz, limbShifts, 3 * movedCount);
        ++movedCount;
      }
      if (k === 0) count0 = movedCount;
      else count1 = movedCount;
    }
    const total: number = count0 + count1;
    if (total === 0)
      return { vertices: new Int32Array(0), shifts: new Float64Array(0) };
    const outVertices: Int32Array = new Int32Array(total);
    const outShifts: Float64Array = new Float64Array(3 * total);
    // Both limb vertex arrays are strictly ascending; linear merge in O(total).
    let i0: number = 0;
    let i1: number = 0;
    let outIdx: number = 0;
    while (i0 < count0 && i1 < count1) {
      const v0: number = movedVerts0[i0]!;
      const v1: number = movedVerts1[i1]!;
      const dst: number = 3 * outIdx;
      if (v0 <= v1) {
        outVertices[outIdx++] = v0;
        const src: number = 3 * i0++;
        outShifts[dst] = movedShifts0[src]!;
        outShifts[dst + 1] = movedShifts0[src + 1]!;
        outShifts[dst + 2] = movedShifts0[src + 2]!;
      } else {
        outVertices[outIdx++] = v1;
        const src: number = 3 * i1++;
        outShifts[dst] = movedShifts1[src]!;
        outShifts[dst + 1] = movedShifts1[src + 1]!;
        outShifts[dst + 2] = movedShifts1[src + 2]!;
      }
    }
    while (i0 < count0) {
      outVertices[outIdx] = movedVerts0[i0]!;
      const dst: number = 3 * outIdx++;
      const src: number = 3 * i0++;
      outShifts[dst] = movedShifts0[src]!;
      outShifts[dst + 1] = movedShifts0[src + 1]!;
      outShifts[dst + 2] = movedShifts0[src + 2]!;
    }
    while (i1 < count1) {
      outVertices[outIdx] = movedVerts1[i1]!;
      const dst: number = 3 * outIdx++;
      const src: number = 3 * i1++;
      outShifts[dst] = movedShifts1[src]!;
      outShifts[dst + 1] = movedShifts1[src + 1]!;
      outShifts[dst + 2] = movedShifts1[src + 2]!;
    }
    return { vertices: outVertices, shifts: outShifts };
  };
}

/** Take a shift of a posed point back to the rest pose by Cramer's rule, in place. */
function unposeInto(
  matrices: Float64Array,
  base: number,
  sx: number,
  sy: number,
  sz: number,
  out: Float64Array,
  outBase: number,
): void {
  const a0: number = matrices[base]!;
  const a1: number = matrices[base + 3]!;
  const a2: number = matrices[base + 6]!;
  const b0: number = matrices[base + 1]!;
  const b1: number = matrices[base + 4]!;
  const b2: number = matrices[base + 7]!;
  const c0: number = matrices[base + 2]!;
  const c1: number = matrices[base + 5]!;
  const c2: number = matrices[base + 8]!;
  const bc0: number = b1 * c2 - b2 * c1;
  const bc1: number = b2 * c0 - b0 * c2;
  const bc2: number = b0 * c1 - b1 * c0;
  const size: number = a0 * bc0 + a1 * bc1 + a2 * bc2;
  if (size === 0) {
    out[outBase] = 0;
    out[outBase + 1] = 0;
    out[outBase + 2] = 0;
    return;
  }
  const ca0: number = c1 * a2 - c2 * a1;
  const ca1: number = c2 * a0 - c0 * a2;
  const ca2: number = c0 * a1 - c1 * a0;
  const ab0: number = a1 * b2 - a2 * b1;
  const ab1: number = a2 * b0 - a0 * b2;
  const ab2: number = a0 * b1 - a1 * b0;
  const invSize: number = 1 / size;
  out[outBase] = (sx * bc0 + sy * bc1 + sz * bc2) * invSize;
  out[outBase + 1] = (sx * ca0 + sy * ca1 + sz * ca2) * invSize;
  out[outBase + 2] = (sx * ab0 + sy * ab1 + sz * ab2) * invSize;
}

/** A hinge in the rest pose, with the points of both limbs. */
interface IHinge {
  readonly subset: Int32Array;
  readonly open: readonly [turned: IAutoMovieResolvedBone, other: IAutoMovieResolvedBone];
  readonly end: IAutoMovieResolvedBone["worldPosition"] | undefined;
  readonly limbs: readonly { readonly vertices: Int32Array; readonly points: Float64Array }[];
}

interface IFastHinge {
  readonly restAngle: number;
  readonly minAngle: number;
  readonly maxAngle: number;
  readonly radPerDeg: number;
  readonly px: number;
  readonly py: number;
  readonly pz: number;
  readonly ax: number;
  readonly ay: number;
  readonly az: number;
  readonly subtree: Int32Array;
}

function evalFastHinge(
  hinge: IFastHinge,
  rest: readonly IAutoMovieResolvedBone[],
  angle: number,
): IAutoMovieResolvedBone[] {
  const clamped: number =
    angle < hinge.minAngle
      ? hinge.minAngle
      : angle > hinge.maxAngle
        ? hinge.maxAngle
        : angle;
  const half: number = 0.5 * (clamped - hinge.restAngle) * hinge.radPerDeg;
  const s: number = AutoMovieGeometryMath.sin(half);
  const qx: number = hinge.ax * s;
  const qy: number = hinge.ay * s;
  const qz: number = hinge.az * s;
  const qw: number = AutoMovieGeometryMath.cos(half);
  const xx: number = qx * qx, yy: number = qy * qy, zz: number = qz * qz;
  const xy: number = qx * qy, xz: number = qx * qz, yz: number = qy * qz;
  const wx: number = qw * qx, wy: number = qw * qy, wz: number = qw * qz;
  const r00: number = 1 - 2 * (yy + zz), r01: number = 2 * (xy - wz), r02: number = 2 * (xz + wy);
  const r10: number = 2 * (xy + wz), r11: number = 1 - 2 * (xx + zz), r12: number = 2 * (yz - wx);
  const r20: number = 2 * (xz - wy), r21: number = 2 * (yz + wx), r22: number = 1 - 2 * (xx + yy);
  const out: IAutoMovieResolvedBone[] = rest.slice();
  const { px, py, pz, subtree } = hinge;
  for (let i: number = 0; i < subtree.length; ++i) {
    const idx: number = subtree[i]!;
    const b: IAutoMovieResolvedBone = rest[idx]!;
    const dx: number = b.worldPosition.x - px;
    const dy: number = b.worldPosition.y - py;
    const dz: number = b.worldPosition.z - pz;
    const br: IAutoMovieQuaternion = b.worldRotation;
    out[idx] = {
      ...b,
      worldPosition: {
        x: px + r00 * dx + r01 * dy + r02 * dz,
        y: py + r10 * dx + r11 * dy + r12 * dz,
        z: pz + r20 * dx + r21 * dy + r22 * dz,
      },
      worldRotation: {
        x: qw * br.x + qx * br.w + qy * br.z - qz * br.y,
        y: qw * br.y - qx * br.z + qy * br.w + qz * br.x,
        z: qw * br.z + qx * br.y - qy * br.x + qz * br.w,
        w: qw * br.w - qx * br.x - qy * br.y - qz * br.z,
      },
    };
  }
  return out;
}
