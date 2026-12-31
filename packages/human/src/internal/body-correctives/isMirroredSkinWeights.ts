import type { IAutoMovieMeshSkin } from "@automovie/interface";

import { MIRROR_TOLERANCE } from "./MIRROR_TOLERANCE";
import { mirrorBoneName } from "./mirrorBoneName";

/**
 * Whether every vertex in `vertices` has skin weights that are the exact sagittal mirror
 * of its partner's weights (with `left*` and `right*` joint slots swapped).
 */
export function isMirroredSkinWeights(
  skin: IAutoMovieMeshSkin,
  partners: Int32Array,
  vertices: ArrayLike<number>,
  tol: number = MIRROR_TOLERANCE,
): boolean {
  if (vertices.length === 0) return true;
  const stride: number = skin.influences ?? 4;
  const joints: readonly string[] = skin.joints;
  const indexByName: ReadonlyMap<string, number> = new Map(
    joints.map((name, i): [string, number] => [name, i]),
  );
  const mirrorSlot: Int32Array = new Int32Array(joints.length);
  for (let i: number = 0; i < joints.length; ++i) {
    const other: string | undefined = mirrorBoneName(joints[i]!);
    mirrorSlot[i] = other === undefined ? i : (indexByName.get(other) ?? -1);
  }
  const { boneIndices, weights } = skin;
  // A carrier can occur several times when the foot shares pivot slots.
  // Sum both rows in their original order. Only positive slots introduce
  // a joint, so each list can have at most one entry per influence.
  const left = new Float64Array(joints.length);
  const right = new Float64Array(joints.length);
  const leftJoints = new Int32Array(stride);
  const rightJoints = new Int32Array(stride);
  for (let k = 0; k < vertices.length; ++k) {
    const v: number = vertices[k]!;
    const w: number = partners[v]!;
    if (w < 0 || partners[w] !== v) return false;
    const a: number = collect(v, left, leftJoints);
    if (v === w) {
      // A midline row must match itself after exchanging sides.
      if (!matches(left, leftJoints, a, left)) return false;
    } else {
      const b: number = collect(w, right, rightJoints);
      // A joint missing from the first row can carry weight on the second.
      if (!matches(left, leftJoints, a, right) || !matches(right, rightJoints, b, left))
        return false;
      for (let i = 0; i < b; ++i) right[rightJoints[i]!] = 0;
    }
    for (let i = 0; i < a; ++i) left[leftJoints[i]!] = 0;
  }
  return true;

  function collect(vertex: number, totals: Float64Array, active: Int32Array): number {
    const first: number = stride * vertex;
    let count: number = 0;
    for (let i = first; i < first + stride; ++i) {
      const weight: number = weights[i]!;
      if (weight <= 0) continue;
      const slot: number = boneIndices[i]!;
      if (totals[slot] === 0) active[count++] = slot;
      totals[slot]! += weight;
    }
    return count;
  }

  function matches(
    totals: Float64Array, active: Int32Array, count: number, opposite: Float64Array,
  ): boolean {
    for (let i = 0; i < count; ++i) {
      const slot: number = active[i]!;
      const sum: number = totals[slot]!;
      if (sum <= tol) continue;
      const expected: number = mirrorSlot[slot]!;
      if (expected < 0 || Math.abs(opposite[expected]! - sum) > tol) return false;
    }
    return true;
  }
}
