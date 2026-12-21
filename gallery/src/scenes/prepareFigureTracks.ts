import { Quaternion, Vector3 } from "three";

import type { SceneTrack } from "./SceneTrack";

/** A world pose in packed row order. */
interface IJointPose {
  position: Vector3;
  rotation: Quaternion;
}

/** 2-DOF display-frame manifold for canonical zero-locked-axis joints:
 * - `1`: forearm (`leftLowerArm` / `rightLowerArm`) -> `R_Y(φ) · R_Z(τ)` (zero X abduction)
 * - `2`: wrist and digits (`*Hand`, `*Thumb*`, `*Index*`, `*Middle*`, `*Ring*`, `*Little*`)
 *   -> `R_Y(φ) · R_X(τ)` (zero Z twist)
 */
type ManifoldKind = 0 | 1 | 2;

/** The parent link and output of a playback row. */
interface IJoint extends IJointPose {
  index: number;
  parent: IJoint | undefined;
  hinge: number;
  manifold: ManifoldKind;
}

const HAND_MANIFOLD_BONE: RegExp =
  /^(left|right)(Hand|(Thumb|Index|Middle|Ring|Little)(Metacarpal|Proximal|Intermediate|Distal))$/u;

/** Classify a canonical Human constrained joint's 2-DOF display-frame manifold. */
function manifoldOf(bone: string): ManifoldKind {
  if (
    bone === "leftLowerArm" || bone === "rightLowerArm" ||
    bone === "jaw" || bone === "leftEye" || bone === "rightEye"
  ) return 1;
  if (HAND_MANIFOLD_BONE.test(bone)) return 2;
  return 0;
}

/**
 * Maximum off-manifold residual (`|2(xw - yz)|` for forearms, `|2(zw + xy)|`
 * for wrists/digits) accepted as quantized zero locked-axis angle on a
 * canonical Human joint (`Int16` worst-case component roundoff yields
 * `~2.5e-4`; a genuine 1° excursion away from gimbal exceeds `3e-3`). Intervals
 * outside this band fall back to world-arc SLERP so real source excursions are
 * never masked.
 */
const MANIFOLD_TOLERANCE: number = 5e-4;

/** Wrap an angular difference onto `(-π, π]`. */
function wrapRadians(delta: number): number {
  let wrapped: number = delta;
  while (wrapped > Math.PI) wrapped -= 2 * Math.PI;
  while (wrapped <= -Math.PI) wrapped += 2 * Math.PI;
  return wrapped;
}

/** Write the unit 2-DOF local quaternion for `manifold` into `out`. */
function composeManifold(manifold: ManifoldKind, phi: number, tau: number, out: Quaternion): void {
  const halfPhi: number = phi * 0.5;
  const halfTau: number = tau * 0.5;
  const sp: number = Math.sin(halfPhi);
  const cp: number = Math.cos(halfPhi);
  const st: number = Math.sin(halfTau);
  const ct: number = Math.cos(halfTau);
  if (manifold === 1) out.set(sp * st, sp * ct, cp * st, cp * ct);
  else out.set(cp * st, sp * ct, -sp * st, cp * ct);
}

/**
 * Bind one independent skeleton per figure, in parent-first evaluation order.
 * The row order exposed to callers stays unchanged.
 *
 * As in Godot 7c97c297 Skeleton3D::set_bone_global_pose, invert the parent
 * frame to recover each child's local offset. Keep recorded world rotations
 * on their own shortest arcs for unconstrained joints. For canonical Human
 * forearms (`R_Y(φ) · R_Z(τ)`) and wrists/digits (`R_Y(φ) · R_X(τ)`) whose
 * stored endpoints lie on their zero-locked-axis 2-DOF display manifold,
 * interpolate `(φ, τ)` linearly in the parent frame so independent world SLERP
 * never drifts off-manifold or blows up near the 90° elbow gimbal singularity.
 * As in ozz 744eb9d9 LocalToModelJob::Run, compose positions down the tree.
 */
export function prepareFigureTracks(
  figures: readonly SceneTrack.IFigure[],
  orders: readonly string[][],
  values: SceneTrack.Values,
  width: number,
  first: number,
  count: number,
  entrySize: number,
  scale: number,
): IFigureTracks {
  const joints: IJoint[] = [];
  const sorted: IJoint[] = [];
  let hingeCount: number = 0;
  for (const [group, figure] of figures.entries()) {
    const parents: Map<string, string | null> = new Map();
    for (const { bone, parent } of figure.bones) parents.set(bone, parent);
    const rows: Map<string, IJoint> = new Map();
    for (const bone of orders[group]!) {
      if (!parents.has(bone)) parents.set(bone, null);
      const joint: IJoint = {
        index: joints.length, parent: undefined, hinge: -1, manifold: 0,
        position: new Vector3(), rotation: new Quaternion(),
      };
      rows.set(bone, joint);
      joints.push(joint);
    }
    const active: Set<IJoint> = new Set();
    function bind(bone: string): IJoint | undefined {
      const joint: IJoint | undefined = rows.get(bone);
      if (joint === undefined || !parents.has(bone)) return joint;
      if (active.has(joint)) throw new Error(`Cyclic bone hierarchy at ${bone}`);
      active.add(joint);
      const parent: string | null = parents.get(bone)!;
      if (parent !== null) joint.parent = bind(parent);
      const manifold: ManifoldKind = joint.parent !== undefined ? manifoldOf(bone) : 0;
      if (manifold !== 0) {
        joint.manifold = manifold;
        joint.hinge = hingeCount++;
      }
      active.delete(joint);
      parents.delete(bone);
      sorted.push(joint);
      return joint;
    }
    for (const bone of orders[group]!) bind(bone);
  }
  const size: number = joints.length;
  // Store local metres, a unit world quaternion and the outgoing half-angle.
  const stride: number = size * 8;
  const keys: Float64Array = new Float64Array(count * stride);
  // For each constrained 2-DOF joint per frame: [phi, tau, dPhi, dTau].
  // `dPhi` is NaN when either endpoint leaves the zero-locked-axis manifold.
  const hingeStride: number = hingeCount * 4;
  const hinges: Float64Array | undefined = hingeCount > 0 ? new Float64Array(count * hingeStride) : undefined;
  const inverse: Quaternion = new Quaternion();
  const previous: Quaternion = new Quaternion();
  const localRot: Quaternion = new Quaternion();
  const origin: Vector3 = new Vector3();
  for (let f: number = 0; f < count; f++) {
    const base: number = (first + f) * width;
    for (const { index, parent, hinge, manifold, position, rotation } of sorted) {
      const stored: number = base + index * entrySize;
      const key: number = f * stride + index * 8;
      rotation.fromArray(values, stored + 3).normalize();
      position.fromArray(values, stored);
      if (parent !== undefined) {
        origin.fromArray(values, base + parent.index * entrySize);
        position.sub(origin).applyQuaternion(inverse.copy(parent.rotation).invert());
      }
      position.divideScalar(scale).toArray(keys, key);
      // Canonicalize exact half turns with the first nonzero component,
      // as in SciPy e29dcb65 _quat_canonical_single.
      if ((rotation.w || rotation.x || rotation.y || rotation.z) < 0)
        rotation.set(-rotation.x, -rotation.y, -rotation.z, -rotation.w);
      if (f > 0) {
        previous.fromArray(keys, key - stride + 3);
        const dot: number = previous.dot(rotation);
        const angle: number = Math.acos(Math.min(1, Math.abs(dot)));
        keys[key - stride + 7] = dot < 0 ? -angle : angle;
      }
      rotation.toArray(keys, key + 3);
      if (hinge >= 0 && hinges !== undefined) {
        const slot: number = f * hingeStride + hinge * 4;
        localRot.multiplyQuaternions(inverse, rotation);
        const lx: number = localRot.x;
        const ly: number = localRot.y;
        const lz: number = localRot.z;
        const lw: number = localRot.w;
        const offManifold: number = manifold === 1
          ? Math.abs(2 * (lx * lw - ly * lz))
          : Math.abs(2 * (lz * lw + lx * ly));
        if (offManifold <= MANIFOLD_TOLERANCE) {
          if (manifold === 1) {
            hinges[slot] = Math.atan2(2 * (ly * lw + lx * lz), lw * lw + lz * lz - ly * ly - lx * lx);
            hinges[slot + 1] = Math.atan2(2 * (lz * lw + lx * ly), lw * lw + ly * ly - lz * lz - lx * lx);
          } else {
            hinges[slot] = Math.atan2(2 * (ly * lw - lx * lz), lw * lw + lx * lx - ly * ly - lz * lz);
            hinges[slot + 1] = Math.atan2(2 * (lx * lw - ly * lz), lw * lw + ly * ly - lx * lx - lz * lz);
          }
        } else {
          hinges[slot] = Number.NaN;
          hinges[slot + 1] = Number.NaN;
        }
        hinges[slot + 2] = Number.NaN;
        hinges[slot + 3] = 0;
        if (f > 0) {
          const prevSlot: number = slot - hingeStride;
          const prevPhi: number = hinges[prevSlot]!;
          const curPhi: number = hinges[slot]!;
          if (Number.isFinite(prevPhi) && Number.isFinite(curPhi)) {
            hinges[prevSlot + 2] = wrapRadians(curPhi - prevPhi);
            hinges[prevSlot + 3] = wrapRadians(hinges[slot + 1]! - hinges[prevSlot + 1]!);
          }
        }
      }
    }
  }
  const hingeJoints: IJoint[] = sorted.filter((joint): boolean => joint.hinge >= 0);
  const hingeActive: Uint8Array = new Uint8Array(size);
  const end: Vector3 = new Vector3();
  function pose(frame: number, t: number): void {
    evaluate(frame, t, joints);
  }
  function snap(frame: number): void {
    if (hinges === undefined) return;
    const f: number = frame - first;
    const base: number = f * stride;
    const hingeBase: number = f * hingeStride;
    for (let i: number = 0; i < hingeJoints.length; ++i) {
      const joint: IJoint = hingeJoints[i]!;
      const slot: number = hingeBase + joint.hinge * 4;
      const phi: number = hinges[slot]!;
      if (!Number.isFinite(phi)) {
        hingeActive[joint.index] = 0;
        continue;
      }
      const parentIndex: number = joint.parent!.index;
      if (hingeActive[parentIndex] === 1) previous.copy(joints[parentIndex]!.rotation);
      else previous.fromArray(keys, base + parentIndex * 8 + 3);
      composeManifold(joint.manifold, phi, hinges[slot + 1]!, localRot);
      joint.rotation.multiplyQuaternions(previous, localRot);
      hingeActive[joint.index] = 1;
    }
  }
  function evaluate(frame: number, t: number, output: readonly IJointPose[]): void {
    const f: number = frame - first;
    const base: number = f * stride;
    const hingeBase: number = f * hingeStride;
    for (let i: number = 0; i < size; ++i) {
      const { index, parent, hinge, manifold } = sorted[i]!;
      const { position, rotation } = output[index]!;
      const a: number = base + index * 8;
      const b: number = a + stride;
      position.fromArray(keys, a).lerp(end.fromArray(keys, b), t);
      if (parent !== undefined) {
        const basis: IJointPose = output[parent.index]!;
        position.applyQuaternion(basis.rotation).add(basis.position);
      }
      if (hinge >= 0 && hinges !== undefined && parent !== undefined) {
        const slot: number = hingeBase + hinge * 4;
        const dPhi: number = hinges[slot + 2]!;
        if (Number.isFinite(dPhi)) {
          composeManifold(manifold, hinges[slot]! + t * dPhi, hinges[slot + 1]! + t * hinges[slot + 3]!, localRot);
          rotation.multiplyQuaternions(output[parent.index]!.rotation, localRot);
          continue;
        }
      }
      const turn: number = keys[a + 7]!;
      const angle: number = Math.abs(turn);
      if (angle === 0) rotation.fromArray(keys, a + 3);
      else {
        const sine: number = Math.sin(angle);
        const p: number = Math.sin((1 - t) * angle) / sine;
        const q: number = Math.sin(t * turn) / sine;
        rotation.set(
          keys[a + 3]! * p + keys[b + 3]! * q,
          keys[a + 4]! * p + keys[b + 4]! * q,
          keys[a + 5]! * p + keys[b + 5]! * q,
          keys[a + 6]! * p + keys[b + 6]! * q,
        ).normalize();
      }
    }
  }
  // For a constant-speed rotation R and a linear local offset d, the
  // acceleration of R d has norm at most θ² max|d| + 2θ |Δd|. The linear
  // interpolation remainder (NIST DLMF 3.3.5) bounds each coordinate's
  // excursion past the chord by one eighth of this plus the parent's error.
  function sweep(visit: SceneTrack.VisitArc, attachments?: VisitAttachments): void {
    // A visitor can read the playback cursor while inspecting the arc.
    // Allocate a separate pose only when a chord needs interior samples.
    let samples: IJointPose[] | undefined;
    const padding: Float64Array = new Float64Array(size);
    const turns: Float64Array = new Float64Array(size);
    const endpointPosition: Vector3 = new Vector3();
    function sample(frame: number, index: number, t: number): IJointPose {
      samples ??= joints.map((): IJointPose => ({
        position: new Vector3(), rotation: new Quaternion(),
      }));
      evaluate(frame, t, samples);
      return samples[index]!;
    }
    for (let f: number = 0; f + 1 < count; f++) {
      let maximum: number = 0;
      const hingeBase: number = f * hingeStride;
      for (const joint of sorted) {
        const parent: IJoint | undefined = joint.parent;
        if (joint.hinge >= 0 && hinges !== undefined && parent !== undefined) {
          const slot: number = hingeBase + joint.hinge * 4;
          const dPhi: number = hinges[slot + 2]!;
          if (Number.isFinite(dPhi)) {
            const parentTurn: number = turns[parent.index]!;
            const absPhi: number = Math.abs(dPhi);
            const absTau: number = Math.abs(hinges[slot + 3]!);
            const omega: number = parentTurn + absPhi + absTau;
            const alpha: number = parentTurn * (absPhi + absTau) + absPhi * absTau;
            turns[joint.index] = Math.sqrt(omega * omega + alpha);
          } else turns[joint.index] = 2 * Math.abs(keys[f * stride + joint.index * 8 + 7]!);
        } else turns[joint.index] = 2 * Math.abs(keys[f * stride + joint.index * 8 + 7]!);
        if (parent === undefined) continue;
        const key: number = f * stride + joint.index * 8;
        const angle: number = turns[parent.index]!;
        let error: number = padding[parent.index]!;
        if (angle > 0) {
          origin.fromArray(keys, key);
          end.fromArray(keys, key + stride);
          const radius: number = Math.max(origin.length(), end.length());
          error += angle * (angle * radius + 2 * origin.distanceTo(end)) / 8;
        }
        padding[joint.index] = error;
        maximum = Math.max(maximum, error);
      }
      attachments?.(first + f, visit, padding,
        (index: number) => turns[index]!,
        sample);
      if (maximum === 0) continue;
      // Splitting a chord into n equal intervals divides the remainder by
      // n². Keep the framing margin within half a stored position unit.
      const pieces: number = Math.ceil(Math.sqrt(2 * scale * maximum));
      const divisor: number = pieces * pieces;
      for (let i: number = 0; i <= pieces; i++) {
        const endpoint: boolean = i === 0 || i === pieces;
        if (!endpoint) sample(first + f, 0, i / pieces);
        const base: number = (first + f + (i === pieces ? 1 : 0)) * width;
        for (const joint of sorted) {
          const error: number = padding[joint.index]!;
          if (error === 0) continue;
          const point: Vector3 = endpoint
            ? endpointPosition.fromArray(values, base + joint.index * entrySize).divideScalar(scale)
            : samples![joint.index]!.position;
          visit(point, error / divisor);
        }
      }
    }
  }
  return { joints, hasHinges: hingeCount > 0, hingeActive, pose, snap, sweep };
}

interface IFigureTracks {
  joints: readonly IJoint[];
  hasHinges: boolean;
  hingeActive: Uint8Array;
  pose(frame: number, t: number): void;
  snap(frame: number): void;
  sweep(visit: SceneTrack.VisitArc, attachments?: VisitAttachments): void;
}

type VisitAttachments = (
  frame: number, visit: SceneTrack.VisitArc, padding: Float64Array,
  angle: (index: number) => number,
  sample: (frame: number, index: number, t: number) => IJointPose,
) => void;
