import type { IAutoMovieMeshSkin } from "@automovie/interface";

import type { IHeldVertex } from "./IHeldVertex";
import type { ISkinBone } from "./ISkinBone";

/**
 * List the vertices of a skin that a pose can swing away from their bones: those that joints
 * with different bones move, and more than one of them by more than a trace.
 *
 * Joints that carry the same pieces, such as the helpers that spread a twist along one bone,
 * count as one, because they turn about that bone's line and keep every distance from it.
 *
 * @returns The vertices, increasing, each with how far it takes its way back.
 */
export function listHeldVertices(
  { joints, boneIndices, weights, influences: stride = 4 }: Pick<
    IAutoMovieMeshSkin,
    "joints" | "boneIndices" | "weights" | "influences"
  >,
  bones: readonly ISkinBone[],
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
  const kinds: string[] = [...new Set(names)];
  const kindOf: Int32Array = Int32Array.from(names, (name) =>
    kinds.indexOf(name),
  );
  const sums: Float64Array = new Float64Array(kinds.length);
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
    if (any && loose > TRACE)
      out.push({ vertex: v, share: Math.min(1, (loose - TRACE) / (LOOSE - TRACE)) });
  }
  return out;
}

/** Share of the bones beside the strongest one up to which a vertex counts as that one's alone. Own. */
const TRACE: number = 0.01;

/** The same share from which a vertex takes its whole way back. Own. */
const LOOSE: number = 0.05;
