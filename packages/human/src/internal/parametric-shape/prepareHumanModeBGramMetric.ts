import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { IHumanModeBBasis } from "./IHumanModeBBasis";
import type { IHumanModeBGramMetric } from "./IHumanModeBGramMetric";

/**
 * Prepare an exact `O(D^2)` float64 vertex-equivalent parameter L2 metric over
 * a Mode-B shape basis using thin Householder QR (`R^T R = B^T B`).
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/shape/gnm_utils.py:329-378`.
 */
export function prepareHumanModeBGramMetric(
  basis: IHumanModeBBasis,
): IHumanModeBGramMetric {
  const vertexCount: number = basis.vertexCount;
  const rows: number = 3 * vertexCount;
  const cols: number = basis.entries.length;
  const names: string[] = [];
  const dense: Float64Array = new Float64Array(rows * cols);

  for (let c: number = 0; c < cols; ++c) {
    const entry = basis.entries[c]!;
    names.push(entry.name);
    const indices: Uint32Array | null = entry.indices;
    const deltas: Float32Array = entry.deltas;
    if (indices === null) {
      if (deltas.length !== rows)
        throw new RangeError(
          `mode-b dense component "${entry.name}" delta length (${deltas.length}) does not match 3 * vertexCount (${rows}).`,
        );
      for (let r: number = 0; r < rows; ++r)
        dense[r * cols + c] = deltas[r]!;
    } else {
      if (deltas.length !== 3 * indices.length)
        throw new RangeError(
          `mode-b sparse component "${entry.name}" delta length (${deltas.length}) does not match 3 * indices (${3 * indices.length}).`,
        );
      for (let k: number = 0; k < indices.length; ++k) {
        const v: number = indices[k]!;
        if (v >= vertexCount)
          throw new RangeError(
            `mode-b sparse component "${entry.name}" vertex index ${v} out of range [0, ${vertexCount}).`,
          );
        const baseRow: number = 3 * v;
        const src: number = 3 * k;
        dense[baseRow * cols + c] = deltas[src]!;
        dense[(baseRow + 1) * cols + c] = deltas[src + 1]!;
        dense[(baseRow + 2) * cols + c] = deltas[src + 2]!;
      }
    }
  }

  const upperFactor: Float64Array =
    AutoMovieGeometryDenseLinearAlgebraOperations.prepareBasisGramFactor(
      dense,
      rows,
      cols,
    );
  const invSqrtV: number = vertexCount > 0 ? 1 / Math.sqrt(vertexCount) : 0;

  function normDelta(
    a: ArrayLike<number>,
    b: ArrayLike<number> | null,
  ): number {
    if (a.length !== cols || (b !== null && b.length !== cols))
      throw new RangeError(
        `mode-b gram metric weight vector length must equal basis dimension (${cols}).`,
      );
    let sumSq: number = 0;
    for (let i: number = 0; i < cols; ++i) {
      let acc: number = 0;
      const rowOffset: number = i * cols;
      for (let j: number = i; j < cols; ++j) {
        const w: number = b === null ? a[j]! : a[j]! - b[j]!;
        acc += upperFactor[rowOffset + j]! * w;
      }
      sumSq += acc * acc;
    }
    return Math.sqrt(sumSq);
  }

  return {
    dimension: cols,
    vertexCount,
    names,
    upperFactor,
    norm: (weights: ArrayLike<number>): number => normDelta(weights, null),
    distance: (
      weightsA: ArrayLike<number>,
      weightsB: ArrayLike<number>,
    ): number => normDelta(weightsA, weightsB),
    rmsVertexDisplacement: (weights: ArrayLike<number>): number =>
      normDelta(weights, null) * invSqrtV,
  };
}
