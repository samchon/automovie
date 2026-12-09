import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

interface ISparseMorphTarget {
  readonly indices: Int32Array;
  readonly deltas: Float64Array;
}

/**
 * Prepare a zero-allocation morph-target evaluator backed by sparse non-zero
 * delta tables and a reused `Float64Array` scratch buffer.
 *
 * Compact corrective targets move only a small joint neighbourhood, so sparse
 * storage avoids scanning millions of zero entries on dense meshes.
 */
export function prepareMorphedPositionsBuffer(
  mesh: IAutoMovieMesh,
): (
  morphWeights: readonly (number | undefined)[] | undefined,
) => Float64Array {
  const rest: Float64Array = Float64Array.from(mesh.positions);
  const targets: readonly ISparseMorphTarget[] = (mesh.targets ?? []).map(
    (target: IAutoMovieMeshMorphTarget): ISparseMorphTarget => {
      let count: number = 0;
      const src: readonly number[] = target.positions;
      for (let i: number = 0; i < src.length; ++i) {
        const value: number = src[i]!;
        if (value !== 0) ++count;
      }
      const indices: Int32Array = new Int32Array(count);
      const deltas: Float64Array = new Float64Array(count);
      let at: number = 0;
      for (let i: number = 0; i < src.length; ++i) {
        const d: number = src[i]!;
        if (d !== 0) {
          indices[at] = i;
          deltas[at] = d;
          ++at;
        }
      }
      return { indices, deltas };
    },
  );
  const scratch: Float64Array = new Float64Array(rest.length);
  return (
    morphWeights: readonly (number | undefined)[] | undefined,
  ): Float64Array => {
    if (morphWeights === undefined || targets.length === 0) return rest;
    let active: boolean = false;
    for (let t: number = 0; t < targets.length; ++t) {
      if ((morphWeights[t] ?? 0) !== 0 && targets[t]!.indices.length > 0) {
        active = true;
        break;
      }
    }
    if (!active) return rest;
    scratch.set(rest);
    for (let t: number = 0; t < targets.length; ++t) {
      const weight: number = morphWeights[t] ?? 0;
      if (weight === 0) continue;
      const { indices, deltas } = targets[t]!;
      for (let k: number = 0; k < indices.length; ++k) {
        const idx: number = indices[k]!;
        scratch[idx] = scratch[idx]! + weight * deltas[k]!;
      }
    }
    return scratch;
  };
}
