import type { IAutoMovieMeshSkin } from "@automovie/interface";

import type { IHeldVertex } from "./IHeldVertex";
import type { ISkinBone } from "./ISkinBone";
import type { ISkinHoldRule } from "./ISkinHoldRule";

/**
 * List the vertices of a skin that a pose can swing away from their bones: those that joints
 * with different bones move, and more than one of them by more than `rule.alone`.
 *
 * Joints that carry the same pieces, such as the helpers that spread a twist along one bone,
 * count as one, because they turn about that bone's line and keep every distance from it.
 *
 * @param rule The shares of the other bones between which the way back sets in.
 * @returns The vertices, increasing, each with how far it takes its way back.
 */
export function listHeldVertices(
  { joints, boneIndices, weights, influences: stride = 4 }: Pick<
    IAutoMovieMeshSkin,
    "joints" | "boneIndices" | "weights" | "influences"
  >,
  bones: readonly ISkinBone[],
  { alone = 0, whole: full = alone }: Pick<ISkinHoldRule, "alone" | "whole"> = {},
): IHeldVertex[] {
  const lines: ReadonlyMap<string, string> = new Map(
    bones.map(({ joint, pieces }): [string, string] => [
      joint,
      JSON.stringify(pieces),
    ]),
  );
  // A joint without pieces is a bone of its own.
  const names: readonly string[] = joints.map(
    (joint) => lines.get(joint) ?? joint,
  );
  const lined: readonly boolean[] = joints.map((joint) => lines.has(joint));
  const kinds: Map<string, number> = new Map();
  for (const name of names)
    if (!kinds.has(name)) kinds.set(name, kinds.size);
  const kindOf: Int32Array = Int32Array.from(names, (name) => kinds.get(name)!);
  const sums: Float64Array = new Float64Array(kinds.size);
  const out: IHeldVertex[] = [];
  for (let v: number = 0; v < weights.length / stride; ++v) {
    let whole: number = 0;
    let most: number = 0;
    let any: boolean = false;
    for (let k: number = stride * v; k < stride * (v + 1); ++k) {
      const weight: number = weights[k]!;
      if (weight <= 0) continue;
      const kind: number = kindOf[boneIndices[k]!]!;
      sums[kind] = sums[kind]! + weight;
      whole += weight;
      most = Math.max(most, sums[kind]!);
      any ||= lined[boneIndices[k]!]!;
    }
    for (let k: number = stride *
      v; k < stride * (v +
      1); ++k)
      sums[kindOf[boneIndices[k]!]!] = 0;
    const loose: number = whole > 0 ? 1 - most / whole : 0;
    if (any && loose > alone)
      out.push({
        vertex: v,
        share: loose < full ? (loose - alone) / (full - alone) : 1,
      });
  }
  return out;
}
