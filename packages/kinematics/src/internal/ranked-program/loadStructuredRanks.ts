import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { IRankedState } from "./IRankedState";
import type { IStructuredRank } from "./IStructuredRank";
import { RANKED_LIMITS } from "./RANKED_LIMITS";

/**
 * Bring all structured ranks to one scale while keeping single-column rows implicit
 * (`rows[row] === null`) until first touched by active-set entry or an overlapping reflection.
 *
 * Uses two-pass scaled Euclidean norms so extreme magnitudes (`1e±200`) neither overflow to
 * `Infinity` nor underflow to `0`.
 *
 * @param apart Whether each row of the first rank gets its own factor.
 * @param forcedScales Optional global per-rank scales when solving an independent component.
 */
export function loadStructuredRanks(
  {
    size,
    work,
    ranks,
    weights,
    rounds,
    tolerance,
    miss = Infinity,
  }: {
    readonly work?: IRankedState["work"];
    readonly size: number;
    readonly ranks: readonly IStructuredRank[];
    readonly weights: Float64Array;
    readonly rounds: number;
    readonly tolerance?: number;
    readonly miss?: number;
  },
  apart: boolean,
  forcedScales?: Float64Array,
  localFirst: boolean = false,
  precomputedEnds?: Int32Array,
  precomputedInvSqrtWeights?: Float64Array,
): IRankedState {
  let ends: Int32Array;
  if (precomputedEnds !== undefined) {
    ends = precomputedEnds;
  } else {
    ends = new Int32Array(ranks.length + 1);
    for (let rank: number = 0; rank < ranks.length; ++rank)
      ends[rank + 1] = ends[rank]! + ranks[rank]!.lower.length;
  }
  const count: number = ends[ranks.length]!;
  let invSqrtWeights: Float64Array;
  if (precomputedInvSqrtWeights !== undefined) {
    invSqrtWeights = precomputedInvSqrtWeights;
  } else {
    invSqrtWeights = new Float64Array(size);
    for (let column: number = 0; column < size; ++column)
      invSqrtWeights[column] = 1 / Math.sqrt(weights[column]!);
  }

  const rows: (Float64Array | null)[] = new Array<Float64Array | null>(
    count,
  ).fill(null);
  const diagCol: Int32Array = new Int32Array(count).fill(-1);
  const diagVal: Float64Array = new Float64Array(count);
  const rowFirst: Int32Array = new Int32Array(count);
  const rowLast: Int32Array = new Int32Array(count);
  const origFirst: Int32Array = new Int32Array(count);
  const origLast: Int32Array = new Int32Array(count);
  const least: Float64Array = new Float64Array(count);
  const most: Float64Array = new Float64Array(count);
  const norms: Float64Array = new Float64Array(count);
  const given: Float64Array = new Float64Array(count);
  const factors: Float64Array = new Float64Array(count);
  const scales: Float64Array = new Float64Array(ranks.length);

  for (let rank: number = 0; rank < ranks.length; ++rank) {
    const spec: IStructuredRank = ranks[rank]!;
    const start: number = ends[rank]!;
    let maxNorm: number = 0;

    if (spec.kind === "room") {
      // Diagonal rows 0..size-1 stay implicit (zero Float64Array(size) allocation).
      for (let unknown: number = 0; unknown < size; ++unknown) {
        const globalRow: number = start + unknown;
        const val: number = invSqrtWeights[unknown]!;
        diagCol[globalRow] = unknown;
        diagVal[globalRow] = val;
        rowFirst[globalRow] = unknown;
        rowLast[globalRow] = unknown;
        origFirst[globalRow] = unknown;
        origLast[globalRow] = unknown;
        norms[globalRow] = val;
        factors[globalRow] = 1;
        if (val > maxNorm) maxNorm = val;
      }
      // Sparse linear limits after the diagonal rows.
      const scratch: Float64Array = new Float64Array(size);
      const touched: number[] = [];
      for (let l: number = 0; l < spec.lines.length; ++l) {
        const globalRow: number = start + size + l;
        const terms = spec.lines[l]!;
        touched.length = 0;
        for (let t: number = 0; t < terms.length; ++t) {
          const [u, share] = terms[t]!;
          if (scratch[u] === 0) touched.push(u);
          scratch[u] = scratch[u]! + share;
        }
        let firstNz: number = size;
        let lastNz: number = -1;
        let peak: number = 0;
        for (let t: number = 0; t < touched.length; ++t) {
          const u: number = touched[t]!;
          const raw: number = scratch[u]!;
          if (raw === 0) continue;
          if (u < firstNz) firstNz = u;
          if (u > lastNz) lastNz = u;
          const absVal: number = Math.abs(raw * invSqrtWeights[u]!);
          if (absVal > peak) peak = absVal;
        }
        origFirst[globalRow] = firstNz;
        origLast[globalRow] = lastNz;
        factors[globalRow] = 1;
        if (peak === 0) {
          rowFirst[globalRow] = size;
          rowLast[globalRow] = -1;
          norms[globalRow] = 0;
        } else if (firstNz === lastNz) {
          const val: number = scratch[firstNz]! * invSqrtWeights[firstNz]!;
          diagCol[globalRow] = firstNz;
          diagVal[globalRow] = val;
          rowFirst[globalRow] = firstNz;
          rowLast[globalRow] = firstNz;
          norms[globalRow] = Math.abs(val);
        } else {
          const entries: Float64Array = new Float64Array(size);
          let sumSq: number = 0;
          // `touched` can name an unknown twice when its shares cancel on the way.
          for (let u: number = firstNz; u <= lastNz; ++u) {
            const raw: number = scratch[u]!;
            if (raw === 0) continue;
            const val: number = raw * invSqrtWeights[u]!;
            entries[u] = val;
            const ratio: number = val / peak;
            sumSq += ratio * ratio;
          }
          rows[globalRow] = entries;
          rowFirst[globalRow] = firstNz;
          rowLast[globalRow] = lastNz;
          norms[globalRow] = peak * Math.sqrt(sumSq);
        }
        for (let t: number = 0; t < touched.length; ++t)
          scratch[touched[t]!] = 0;
        if (norms[globalRow]! > maxNorm) maxNorm = norms[globalRow]!;
      }
    } else {
      const shares: Float64Array | null = spec.weights;
      const rowCount: number = spec.lower.length;
      for (let row: number = 0; row < rowCount; ++row) {
        const globalRow: number = start + row;
        const share: number = shares ? Math.sqrt(shares[row]!) : 1;
        const src: Float64Array =
          spec.kind === "rows" ? spec.rows[row]! : spec.matrix;
        const offset: number = spec.kind === "rows" ? 0 : size * row;

        let firstNz: number = size;
        let lastNz: number = -1;
        let nnz: number = 0;
        let peak: number = 0;
        for (let column: number = 0; column < size; ++column) {
          const raw: number = src[offset + column]!;
          if (raw === 0) continue;
          if (firstNz === size) firstNz = column;
          lastNz = column;
          ++nnz;
          if (share !== 0) {
            const absVal: number = Math.abs(
              share * (raw * invSqrtWeights[column]!),
            );
            if (absVal > peak) peak = absVal;
          }
        }
        origFirst[globalRow] = firstNz;
        origLast[globalRow] = lastNz;
        factors[globalRow] = share;

        if (share === 0 || nnz === 0 || peak === 0) {
          rowFirst[globalRow] = size;
          rowLast[globalRow] = -1;
          norms[globalRow] = 0;
        } else if (nnz === 1) {
          const val: number =
            share * (src[offset + firstNz]! * invSqrtWeights[firstNz]!);
          diagCol[globalRow] = firstNz;
          diagVal[globalRow] = val;
          rowFirst[globalRow] = firstNz;
          rowLast[globalRow] = firstNz;
          norms[globalRow] = Math.abs(val);
        } else {
          const entries: Float64Array = new Float64Array(size);
          let sumSq: number = 0;
          for (let column: number = firstNz; column <= lastNz; ++column) {
            const raw: number = src[offset + column]!;
            if (raw === 0) continue;
            const val: number = share * (raw * invSqrtWeights[column]!);
            entries[column] = val;
            const ratio: number = val / peak;
            sumSq += ratio * ratio;
          }
          rows[globalRow] = entries;
          rowFirst[globalRow] = firstNz;
          rowLast[globalRow] = lastNz;
          norms[globalRow] = peak * Math.sqrt(sumSq);
        }
        if (norms[globalRow]! > maxNorm) maxNorm = norms[globalRow]!;
      }
    }

    scales[rank] =
      forcedScales !== undefined && !(localFirst && rank === 0)
        ? forcedScales[rank]!
        : maxNorm > 0
          ? 1 / maxNorm
          : 1;
    for (let row: number = start; row < ends[rank + 1]!; ++row) {
      const rowNorm: number = norms[row]!;
      const scale: number =
        apart && rank === 0 ? (rowNorm > 0 ? 1 / rowNorm : 1) : scales[rank]!;
      const factor: number = factors[row]! * scale;
      const entries: Float64Array | null = rows[row]!;
      if (entries === null) {
        if (diagCol[row]! >= 0) diagVal[row] = diagVal[row]! * scale;
      } else {
        const lo: number = rowFirst[row]!;
        const hi: number = rowLast[row]!;
        for (let column: number = lo; column <= hi; ++column)
          entries[column] = entries[column]! * scale;
      }
      const scaledNorm: number = rowNorm * scale;
      given[row] = scaledNorm * scaledNorm;
      factors[row] = factor;
      // A row without weight asks for nothing, and 0 times an open bound is no number.
      least[row] = factor > 0 ? spec.lower[row - start]! * factor : -Infinity;
      most[row] = factor > 0 ? spec.upper[row - start]! * factor : Infinity;
    }
  }

  const diagByCol: number[][] = Array.from(
    { length: size },
    (): number[] => [],
  );
  const denseRows: number[] = [];
  for (let row: number = 0; row < count; ++row) {
    if (rows[row] !== null) denseRows.push(row);
    else if (diagCol[row]! >= 0) diagByCol[diagCol[row]!]!.push(row);
  }

  let maxSoftRankRows: number = 0;
  for (let rank: number = apart ? 1 : 0; rank < ranks.length; ++rank) {
    const rankRows: number = ends[rank + 1]! - ends[rank]!;
    if (rankRows > maxSoftRankRows) maxSoftRankRows = rankRows;
  }
  const maxActive: number = Math.min(count, size + maxSoftRankRows) + 1;

  return {
    ...(work && { work }),
    size,
    invSqrtWeights,
    ends,
    rows,
    diagCol,
    diagVal,
    diagByCol,
    denseRows,
    rowFirst,
    rowLast,
    origFirst,
    origLast,
    boundsScratch: new Float64Array(count + 1),
    mirrorCols: new Int32Array(size),
    mirrorVals: new Float64Array(size),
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
      { maxDimension: Math.max(size, 1), maxActive },
    ),
    vector: new Float64Array(size),
    settled: 0,
    columns: [],
    reflections: [],
    misses: new Float64Array(count),
    pressures: new Float64Array(count),
    changes: 0,
    limit: rounds,
    exactRounds:
      tolerance !== undefined && tolerance > 0
        ? Math.min(RANKED_LIMITS.exactRounds, 3)
        : RANKED_LIMITS.exactRounds,
    exactStep:
      tolerance !== undefined && tolerance > 0
        ? Math.max(RANKED_LIMITS.exactStep, tolerance * tolerance)
        : RANKED_LIMITS.exactStep,
    exact:
      tolerance !== undefined && tolerance > 0
        ? Math.max(RANKED_LIMITS.exact, tolerance)
        : RANKED_LIMITS.exact,
    miss,
    progress:
      tolerance !== undefined && tolerance > 0
        // Dimensionless 1e-4 safety margin below `tolerance^2` ensures objective progress stops only well inside caller tolerance.
        ? Math.max(RANKED_LIMITS.progress, tolerance * tolerance * 1e-4)
        : RANKED_LIMITS.progress,
  };
}
