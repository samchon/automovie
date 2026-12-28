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
  for (let k: number = 0; k < vertices.length; ++k) {
    const v: number = vertices[k]!;
    const w: number = partners[v]!;
    if (w < 0) return false;
    const baseV: number = stride * v;
    const baseW: number = stride * w;
    for (let s: number = 0; s < stride; ++s) {
      const wv: number = weights[baseV + s]!;
      if (wv <= tol) continue;
      const expected: number = mirrorSlot[boneIndices[baseV + s]!]!;
      if (expected < 0) return false;
      let matched: number = 0;
      for (let t: number = 0; t < stride; ++t)
        if (boneIndices[baseW + t] === expected) matched += weights[baseW + t]!;
      if (Math.abs(matched - wv) > tol) return false;
    }
    for (let t: number = 0; t < stride; ++t) {
      const ww: number = weights[baseW + t]!;
      if (ww <= tol) continue;
      const expected: number = mirrorSlot[boneIndices[baseW + t]!]!;
      if (expected < 0) return false;
      let matched: number = 0;
      for (let s: number = 0; s < stride; ++s)
        if (boneIndices[baseV + s] === expected) matched += weights[baseV + s]!;
      if (Math.abs(matched - ww) > tol) return false;
    }
  }
  return true;
}
