import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IRankedState } from "./IRankedState";
import { RANKED_LIMITS } from "./RANKED_LIMITS";

/**
 * Bring all rows to one scale.
 *
 * The unknowns are divided by the roots of their weights, and one factor for a
 * whole rank makes its longest row 1. A factor for each row would change what
 * least squares mean inside the rank.
 *
 * @param apart Whether each row of the first rank gets its own factor. That is
 * right only when all of them can be kept.
 */
export function loadRanks(
  { size, ranks, weights, rounds, tolerance }: AutoMovieKinematicsRankedProgram.IProps,
  apart: boolean,
): IRankedState {
  const ends: Int32Array = new Int32Array(ranks.length + 1);
  ranks.forEach(({ lower }, rank: number): void => {
    ends[rank + 1] = ends[rank]! + lower.length;
  });
  const count: number = ends[ranks.length]!;
  const invSqrtWeights: Float64Array = new Float64Array(size);
  for (let column: number = 0; column < size; ++column)
    invSqrtWeights[column] = 1 / Math.sqrt(weights[column]!);
  const rows: Float64Array[] = new Array<Float64Array>(count);
  const rowFirst: Int32Array = new Int32Array(count);
  const rowLast: Int32Array = new Int32Array(count);
  const origFirst: Int32Array = new Int32Array(count);
  const origLast: Int32Array = new Int32Array(count);
  const least: Float64Array = new Float64Array(count);
  const most: Float64Array = new Float64Array(count);
  const given: Float64Array = new Float64Array(count);
  const factors: Float64Array = new Float64Array(count);
  const scales: Float64Array = new Float64Array(ranks.length);
  ranks.forEach((
    { matrix, lower, upper, weights: shares },
    rank: number,
  ): void => {
    const start: number = ends[rank]!;
    let longest: number = 0;
    for (let row: number = 0; row < lower.length; ++row) {
      const globalRow: number = start + row;
      const entries: Float64Array = new Float64Array(size);
      const share: number = shares ? Math.sqrt(shares[row]!) : 1;
      const offset: number = size * row;
      let square: number = 0;
      let firstNz: number = size;
      let lastNz: number = -1;
      for (let column: number = 0; column < size; ++column) {
        const raw: number = matrix[offset + column]!;
        if (raw === 0) continue;
        if (firstNz === size) firstNz = column;
        lastNz = column;
        if (share !== 0) {
          const scaled: number = share * raw * invSqrtWeights[column]!;
          entries[column] = scaled;
          square += scaled * scaled;
        }
      }
      rows[globalRow] = entries;
      rowFirst[globalRow] = share === 0 ? size : firstNz;
      rowLast[globalRow] = share === 0 ? -1 : lastNz;
      origFirst[globalRow] = firstNz;
      origLast[globalRow] = lastNz;
      given[globalRow] = square;
      factors[globalRow] = share;
      if (square > longest) longest = square;
    }
    scales[rank] = longest > 0 ? 1 / Math.sqrt(longest) : 1;
    for (let row: number = start; row < ends[rank + 1]!; ++row) {
      const scale: number = apart && rank === 0 ? given[row]! > 0 ? 1 / Math.sqrt(given[row]!) : 1 : scales[rank]!;
      const factor: number = factors[row]! * scale;
      const entries: Float64Array = rows[row]!;
      const lo: number = rowFirst[row]!;
      const hi: number = rowLast[row]!;
      for (let column: number = lo; column <= hi; ++column)
        entries[column] = entries[column]! * scale;
      given[row] = given[row]! * scale * scale;
      factors[row] = factor;
      // A row without weight asks for nothing, and 0 times an open bound is no number.
      least[row] = factor > 0 ? lower[row - start]! * factor : -Infinity;
      most[row] = factor > 0 ? upper[row - start]! * factor : Infinity;
    }
  });
  return {
    size,
    invSqrtWeights,
    ends,
    rows,
    rowFirst,
    rowLast,
    origFirst,
    origLast,
    boundsScratch: new Float64Array(count + 1),
    least,
    most,
    given,
    factors,
    scales,
    status: new Uint8Array(count),
    side: new Int8Array(count),
    held: new Uint8Array(count),
    soft: new Uint8Array(count),
    active: [],
    multipliers: [],
    factor: AutoMovieGeometryDenseLinearAlgebraOperations.prepareIncrementalLdl(
      { maxDimension: Math.max(size, 1), maxActive: count + 1 },
    ),
    vector: new Float64Array(size),
    settled: 0,
    columns: [],
    reflections: [],
    misses: new Float64Array(count),
    pressures: new Float64Array(count),
    changes: 0,
    limit: rounds,
    exactRounds: tolerance !== undefined && tolerance > 0
      ? Math.min(RANKED_LIMITS.exactRounds, 3)
      : RANKED_LIMITS.exactRounds,
    exactStep: tolerance !== undefined && tolerance > 0
      ? Math.max(RANKED_LIMITS.exactStep, tolerance * tolerance)
      : RANKED_LIMITS.exactStep,
    exact: tolerance !== undefined && tolerance > 0
      ? Math.max(RANKED_LIMITS.exact, tolerance)
      : RANKED_LIMITS.exact,
    progress: tolerance !== undefined && tolerance > 0
      ? Math.max(RANKED_LIMITS.progress, tolerance * tolerance * 1e-4)
      : RANKED_LIMITS.progress,
  };
}
