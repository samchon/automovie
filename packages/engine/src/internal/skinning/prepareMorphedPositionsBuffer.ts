import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

/**
 * Prepare a zero-allocation morph-target evaluator backed by sparse non-zero
 * delta tables and a reused `Float64Array` scratch buffer.
 *
 * A dense target is scanned once for its nonzero components; a sparse target
 * (glTF sparse accessor: strictly increasing vertex `indices` with one delta
 * triple each) lists its components directly. Compact corrective targets move
 * only a small joint neighbourhood, so neither form scans millions of zero
 * entries per evaluation.
 */
export function prepareMorphedPositionsBuffer(
  mesh: IAutoMovieMesh,
): (
  morphWeights: readonly (number | undefined)[] | undefined,
) => Float64Array {
  const rest: Float64Array = Float64Array.from(mesh.positions);
  const targets: readonly ISparseMorphTarget[] = (mesh.targets ?? []).map(
    (target: IAutoMovieMeshMorphTarget): ISparseMorphTarget => {
      const src: readonly number[] = target.positions;
      const vertices: readonly number[] | null = target.indices ?? null;
      const component = (i: number): number =>
        vertices === null ? i : 3 * vertices[(i / 3) | 0]! + (i % 3);
      let count: number = 0;
      for (let i: number = 0; i < src.length; ++i) if (src[i] !== 0) ++count;
      const indices: Int32Array = new Int32Array(count);
      const deltas: Float64Array = new Float64Array(count);
      let at: number = 0;
      for (let i: number = 0; i < src.length; ++i) {
        const d: number = src[i]!;
        if (d !== 0) {
          indices[at] = component(i);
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

interface ISparseMorphTarget {
  readonly indices: Int32Array;
  readonly deltas: Float64Array;
}
