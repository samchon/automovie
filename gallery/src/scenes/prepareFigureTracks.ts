import { Quaternion, Vector3 } from "three";

import type { SceneTrack } from "./SceneTrack";

/** One joint's keys and the reusable output of its reader. */
interface IJoint {
  index: number;
  parent: IJoint | undefined;
  position: Vector3;
  rotation: Quaternion;
  padding: number;
}

/**
 * Bind one independent skeleton per figure, in parent-first evaluation order.
 * The row order exposed to callers stays unchanged.
 *
 * As in Godot 7c97c297 Skeleton3D::set_bone_global_pose, invert the parent
 * frame to recover each child's local offset. Keep recorded world rotations
 * on their own shortest arcs, including those of independently aimed hands.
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
  for (const [group, figure] of figures.entries()) {
    const parents: Map<string, string | null> = new Map();
    for (const { bone, parent } of figure.bones) parents.set(bone, parent);
    const rows: Map<string, IJoint> = new Map();
    for (const bone of orders[group]!) {
      if (!parents.has(bone)) parents.set(bone, null);
      const joint: IJoint = {
        index: joints.length, parent: undefined,
        position: new Vector3(), rotation: new Quaternion(), padding: 0,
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
  const inverse: Quaternion = new Quaternion();
  const previous: Quaternion = new Quaternion();
  const origin: Vector3 = new Vector3();
  for (let f: number = 0; f < count; f++) {
    const base: number = (first + f) * width;
    for (const { index, parent, position, rotation } of sorted) {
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
    }
  }
  const end: Vector3 = new Vector3();
  function pose(frame: number, t: number): void {
    const base: number = (frame - first) * stride;
    for (let i: number = 0; i < size; ++i) {
      const { index, parent, position, rotation } = sorted[i]!;
      const a: number = base + index * 8;
      const b: number = a + stride;
      position.fromArray(keys, a).lerp(end.fromArray(keys, b), t);
      if (parent !== undefined)
        position.applyQuaternion(parent.rotation).add(parent.position);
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
  function sweep(visit: SceneTrack.VisitArc): void {
    for (let f: number = 0; f + 1 < count; f++) {
      let maximum: number = 0;
      for (const joint of sorted) {
        const parent: IJoint | undefined = joint.parent;
        if (parent === undefined) continue;
        const key: number = f * stride + joint.index * 8;
        const angle: number = 2 * Math.abs(keys[f * stride + parent.index * 8 + 7]!);
        joint.padding = parent.padding;
        if (angle > 0) {
          origin.fromArray(keys, key);
          end.fromArray(keys, key + stride);
          const radius: number = Math.max(origin.length(), end.length());
          joint.padding += angle * (angle * radius + 2 * origin.distanceTo(end)) / 8;
        }
        maximum = Math.max(maximum, joint.padding);
      }
      if (maximum === 0) continue;
      // Splitting a chord into n equal intervals divides the remainder by
      // n². Keep the framing margin within half a stored position unit.
      const pieces: number = Math.ceil(Math.sqrt(2 * scale * maximum));
      const divisor: number = pieces * pieces;
      for (let i: number = 0; i <= pieces; i++) {
        const endpoint: boolean = i === 0 || i === pieces;
        if (!endpoint) pose(first + f, i / pieces);
        const base: number = (first + f + (i === pieces ? 1 : 0)) * width;
        for (const joint of sorted) {
          if (joint.padding === 0) continue;
          const point: Vector3 = endpoint
            ? origin.fromArray(values, base + joint.index * entrySize).divideScalar(scale)
            : joint.position;
          visit(point, joint.padding / divisor);
        }
      }
    }
  }
  return { joints, pose, sweep };
}

interface IFigureTracks {
  joints: readonly IJoint[];
  pose(frame: number, t: number): void;
  sweep(visit: SceneTrack.VisitArc): void;
}
