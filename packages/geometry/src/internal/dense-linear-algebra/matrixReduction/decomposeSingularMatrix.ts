import {
  type IAutoMovieSingularDecomposition,
  type IAutoMovieSingularMatrixBudget,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { SolverRefusal } from "../../refusal/SolverRefusal";

/**
 * Compute a singular value decomposition by cyclic one-sided Jacobi rotations.
 *
 * Rotates the scaled columns of A and accumulates V without forming A^T A.
 * Numerical null columns stay in V, also with fewer rows than columns, and
 * their left directions stay unresolved. LAPACK's preconditioning, scaled-pair
 * rotations and high relative accuracy are not ported.
 *
 * The computed product of two columns with m entries is uncertain by m eps times
 * their lengths. A smaller product is no evidence of an angle, so the rotations
 * end there, and never below 64 eps, where the rounding of the rotations
 * themselves would keep them going.
 *
 * Throws for budgets or dimensions out of range, ragged rows, an exhausted
 * sweep budget, unrepresentable singular values or a reconstruction residual
 * above eight times that angle.
 *
 * The one-sided construction follows LAPACK DGESVJ:
 * https://www.netlib.org/lapack/lapack_routine/dgesvj.f
 *
 * @reference [LAPACK](https://github.com/Reference-LAPACK/lapack): the one-sided Jacobi
 * decomposition
 */
export function decomposeSingularMatrix(
  rows: readonly (readonly number[])[],
  budget: IAutoMovieSingularMatrixBudget,
): IAutoMovieSingularDecomposition {
  const height: number = rows.length;
  const width: number = rows[0]?.length ?? 0;
  if (budget.maxEntries < 1 || budget.maxSweeps < 1)
    throw new Error("singular-matrix: positive work budgets required");
  if (height < 1 || width < 1)
    throw new SolverRefusal("missingEvidence", "singular-matrix: nonempty dimensions required");
  if (height * width > budget.maxEntries || width * width > budget.maxEntries)
    throw new SolverRefusal("exhausted", "singular-matrix: entry budget exhausted");
  let scale: number = 0;
  for (let r: number = 0; r < height; r++) {
    const row: readonly number[] = rows[r]!;
    if (row.length !== width)
      throw new Error("singular-matrix: rectangular rows required");
    for (let c: number = 0; c < width; c++) {
      scale = Math.max(scale, Math.abs(row[c]!));
    }
  }

  // Store columns and right singular vectors in contiguous column-major Float64Arrays.
  const colData: Float64Array = new Float64Array(width * height);
  if (scale !== 0) {
    for (let c: number = 0; c < width; c++) {
      const colOff: number = c * height;
      for (let r: number = 0; r < height; r++)
        colData[colOff + r] = rows[r]![c]! / scale;
    }
  }
  const rightData: Float64Array = new Float64Array(width * width);
  for (let c: number = 0; c < width; c++) rightData[c * width + c] = 1;

  const nullCutoff: number = 8 * Number.EPSILON * Math.max(height, width);
  const tol: number = Math.max(64, height) * Number.EPSILON;
  const colNormSq: Float64Array = new Float64Array(width);
  const colNorm: Float64Array = new Float64Array(width);
  for (let c: number = 0; c < width; c++) {
    const colOff: number = c * height;
    let squared: number = 0;
    for (let r: number = 0; r < height; r++) {
      const v: number = colData[colOff + r]!;
      squared += v * v;
    }
    colNormSq[c] = squared;
    colNorm[c] = Math.sqrt(squared);
  }
  let sweeps: number = 0;
  let maximumCorrelation: number = 0;
  let converged: boolean = scale === 0 || width === 1;
  for (; sweeps < budget.maxSweeps && !converged; sweeps++) {
    maximumCorrelation = 0;
    let largestSquaredNorm: number = 0;
    for (let c: number = 0; c < width; c++) {
      const squared: number = colNormSq[c]!;
      if (squared > largestSquaredNorm) largestSquaredNorm = squared;
    }
    const inactiveSquared: number =
      largestSquaredNorm * nullCutoff * nullCutoff;
    let rotated: boolean = false;
    for (let first: number = 0; first < width; first++) {
      let aa: number = colNormSq[first]!;
      if (aa <= inactiveSquared) continue;
      let normA: number = colNorm[first]!;
      const aOff: number = first * height;
      const raOff: number = first * width;
      for (let second: number = first + 1; second < width; second++) {
        const bb: number = colNormSq[second]!;
        if (bb <= inactiveSquared) continue;
        const bOff: number = second * height;
        let ab: number = 0;
        for (let r: number = 0; r < height; r++)
          ab += colData[aOff + r]! * colData[bOff + r]!;
        const correlation: number = Math.abs(ab) / normA / colNorm[second]!;
        if (correlation > maximumCorrelation) maximumCorrelation = correlation;
        if (correlation <= tol) continue;
        const difference: number = bb - aa;
        // The small root of t^2 + ((bb-aa)/ab)t - 1 = 0 avoids
        // a subtraction of nearby values and never needs a squared ratio.
        const twoAb: number = 2 * ab;
        const denominator: number =
          difference +
          (difference < 0 ? -1 : 1) * hypotBinary64(difference, twoAb);
        const tangent: number =
          denominator === 0 ? 1 : twoAb / denominator;
        const cosine: number = 1 / hypotBinary64(1, tangent);
        const sine: number = cosine * tangent;
        let newAA: number = 0;
        let newBB: number = 0;
        for (let r: number = 0; r < height; r++) {
          const x: number = colData[aOff + r]!;
          const y: number = colData[bOff + r]!;
          const nx: number = cosine * x - sine * y;
          const ny: number = sine * x + cosine * y;
          colData[aOff + r] = nx;
          colData[bOff + r] = ny;
          newAA += nx * nx;
          newBB += ny * ny;
        }
        aa = newAA;
        normA = Math.sqrt(newAA);
        colNormSq[first] = newAA;
        colNorm[first] = normA;
        colNormSq[second] = newBB;
        colNorm[second] = Math.sqrt(newBB);
        const rbOff: number = second * width;
        for (let r: number = 0; r < width; r++) {
          const x: number = rightData[raOff + r]!;
          const y: number = rightData[rbOff + r]!;
          rightData[raOff + r] = cosine * x - sine * y;
          rightData[rbOff + r] = sine * x + cosine * y;
        }
        rotated = true;
        if (aa <= inactiveSquared) break;
      }
    }
    converged = !rotated;
  }
  if (!converged) {
    // The last rotating sweep measured different pairs at different
    // iterates. Report the correlation of the actual remaining columns.
    maximumCorrelation = 0;
    let largest = 0;
    for (const squared of colNormSq) largest = Math.max(largest, squared);
    const inactive = largest * nullCutoff * nullCutoff;
    for (let i = 0; i < width; ++i) {
      if (colNormSq[i]! <= inactive) continue;
      for (let j = i + 1; j < width; ++j) {
        if (colNormSq[j]! <= inactive) continue;
        let product = 0;
        for (let r = 0; r < height; ++r)
          product += colData[i * height + r]! * colData[j * height + r]!;
        maximumCorrelation = Math.max(maximumCorrelation, Math.abs(product) / colNorm[i]! / colNorm[j]!);
      }
    }
  }

  const lengths: Float64Array = new Float64Array(width);
  const order: number[] = new Array<number>(width);
  for (let c: number = 0; c < width; c++) {
    const colOff: number = c * height;
    // Each rotation updates both column norms in the original row order.
    const sumSq = colNormSq[c]!;
    let value: number;
    if (sumSq > 1e-280 && sumSq < 1e280) {
      value = colNorm[c]!;
    } else {
      value = 0;
      for (let r: number = 0; r < height; r++)
        value = hypotBinary64(value, colData[colOff + r]!);
    }
    lengths[c] = value;
    order[c] = c;
  }
  order.sort(
    (a: number, b: number): number => lengths[b]! - lengths[a]! || a - b,
  );
  const singularValues: number[] = new Array<number>(width);
  for (let i: number = 0; i < width; i++) {
    const sv: number = lengths[order[i]!]! * scale;
    // Column lengths of finite entries, rescaled, can overflow binary64.
    if (overflowsBinary64(sv))
      throw new SolverRefusal("nonfinite", "singular-matrix: singular values are not representable");
    singularValues[i] = sv;
  }

  const leftColumns: number[][] = new Array<number[]>(width);
  const rightColumns: number[][] = new Array<number[]>(width);
  // Row-major left-scaled matrix and column-major right matrix for fast
  // contiguous inner products in the reconstruction residual verification.
  const scaledLeft: Float64Array = new Float64Array(height * width);
  // Before any rotation the right basis is a permutation of identity.
  // Its reconstruction needs only one term per entry, including after sorting.
  const direct = converged && sweeps <= 1 ? new Uint32Array(width) : undefined;
  const orderedRight = direct ? undefined : new Float64Array(width * width);
  for (let idx: number = 0; idx < width; idx++) {
    const column: number = order[idx]!;
    const rOff: number = column * width;
    let anchor: number = 0;
    let anchorAbs: number = Math.abs(rightData[rOff]!);
    for (let r: number = 1; r < width; r++) {
      const mag: number = Math.abs(rightData[rOff + r]!);
      if (mag > anchorAbs) {
        anchor = r;
        anchorAbs = mag;
      }
    }
    const sign: number = rightData[rOff + anchor]! < 0 ? -1 : 1;
    const rightCol: number[] = new Array<number>(width);
    for (let r: number = 0; r < width; r++) {
      const rv: number = sign * rightData[rOff + r]!;
      rightCol[r] = rv;
      if (orderedRight) orderedRight[r * width + idx] = rv;
    }
    rightColumns[idx] = rightCol;
    if (direct) direct[column] = idx;

    const len: number = lengths[column]!;
    const cOff: number = column * height;
    const leftCol: number[] = new Array<number>(height);
    for (let r: number = 0; r < height; r++) {
      const lv: number = len === 0 ? 0 : (sign * colData[cOff + r]!) / len;
      leftCol[r] = lv;
      scaledLeft[r * width + idx] = lv * len;
    }
    leftColumns[idx] = leftCol;
  }

  let errSq: number = 0;
  let origSq: number = 0;
  let errMax: number = 0;
  let origMax: number = 0;
  for (let row: number = 0; row < height; row++) {
    const lOff: number = row * width;
    const srcRow: readonly number[] = rows[row]!;
    for (let column: number = 0; column < width; column++) {
      const reconstructed = reconstruct(lOff, column);
      const original: number = scale === 0 ? 0 : srcRow[column]! / scale;
      const diff: number = reconstructed - original;
      const absDiff: number = diff < 0 ? -diff : diff;
      const absOrig: number = original < 0 ? -original : original;
      if (absDiff > errMax) errMax = absDiff;
      if (absOrig > origMax) origMax = absOrig;
      errSq += diff * diff;
      origSq += original * original;
    }
  }
  let errorNorm: number;
  if (errMax === 0) errorNorm = 0;
  else if (errSq > 1e-260 && errSq < 1e260) errorNorm = Math.sqrt(errSq);
  else {
    errorNorm = 0;
    for (let row: number = 0; row < height; row++) {
      const lOff: number = row * width;
      const srcRow: readonly number[] = rows[row]!;
      for (let column: number = 0; column < width; column++) {
        const reconstructed = reconstruct(lOff, column);
        const original: number = scale === 0 ? 0 : srcRow[column]! / scale;
        errorNorm = hypotBinary64(errorNorm, reconstructed - original);
      }
    }
  }
  let originalNorm: number;
  if (origMax === 0) originalNorm = 0;
  else if (origSq > 1e-260 && origSq < 1e260) originalNorm = Math.sqrt(origSq);
  else {
    originalNorm = 0;
    for (let row: number = 0; row < height; row++) {
      const srcRow: readonly number[] = rows[row]!;
      for (let column: number = 0; column < width; column++) {
        const original: number = scale === 0 ? 0 : srcRow[column]! / scale;
        originalNorm = hypotBinary64(originalNorm, original);
      }
    }
  }
  const relativeResidual: number =
    originalNorm === 0 ? 0 : errorNorm / originalNorm;
  if (!converged || relativeResidual > 8 * tol) {
    const refusal = converged
      ? new SolverRefusal("stalled", "singular-matrix: measured reconstruction residual exceeds budget")
      : new SolverRefusal("exhausted", "singular-matrix: orthogonality sweep budget exhausted");
    // Keep unfinished factors available for diagnosis. They do not certify
    // a rank or qualify as a completed singular decomposition.
    throw Object.assign(refusal, {
      partial: {
        columnLengths: singularValues,
        leftColumns,
        rightColumns,
        sweeps,
        orthogonalityTolerance: tol,
        maximumActiveColumnCorrelation: maximumCorrelation,
        relativeReconstructionResidual: relativeResidual,
      },
    });
  }

  const rankThreshold: number = nullCutoff * lengths[order[0]!]!;
  let numericalRank: number = 0;
  for (let c: number = 0; c < width; c++) {
    if (lengths[c]! > rankThreshold) numericalRank++;
  }
  return {
    singularValues,
    leftColumns,
    rightColumns,
    numericalRank,
    relativeNullCutoff: nullCutoff,
    sweeps,
    orthogonalityTolerance: tol,
    maximumActiveColumnCorrelation: maximumCorrelation,
    relativeReconstructionResidual: relativeResidual,
  };

  function reconstruct(left: number, column: number): number {
    if (direct) return scaledLeft[left + direct[column]!]!;
    let value = 0;
    const right = column * width;
    for (let i = 0; i < width; ++i)
      value += scaledLeft[left + i]! * orderedRight![right + i]!;
    return value;
  }
}
