import {
  type IAutoMovieSingularDecomposition,
  type IAutoMovieSingularMatrixBudget,
} from "@automovie/interface";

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
  let sweeps: number = 0;
  let maximumCorrelation: number = 0;
  let converged: boolean = scale === 0 || width === 1;
  for (; sweeps < budget.maxSweeps && !converged; sweeps++) {
    maximumCorrelation = 0;
    let largestSquaredNorm: number = 0;
    for (let c: number = 0; c < width; c++) {
      const colOff: number = c * height;
      let squared: number = 0;
      for (let r: number = 0; r < height; r++) {
        const v: number = colData[colOff + r]!;
        squared += v * v;
      }
      if (squared > largestSquaredNorm) largestSquaredNorm = squared;
    }
    const inactiveSquared: number =
      largestSquaredNorm * nullCutoff * nullCutoff;
    let rotated: boolean = false;
    for (let first: number = 0; first < width; first++) {
      const aOff: number = first * height;
      const raOff: number = first * width;
      for (let second: number = first + 1; second < width; second++) {
        const bOff: number = second * height;
        let aa: number = 0;
        let bb: number = 0;
        let ab: number = 0;
        for (let r: number = 0; r < height; r++) {
          const av: number = colData[aOff + r]!;
          const bv: number = colData[bOff + r]!;
          aa += av * av;
          bb += bv * bv;
          ab += av * bv;
        }
        if (aa <= inactiveSquared || bb <= inactiveSquared) continue;
        const correlation: number =
          Math.abs(ab) / Math.sqrt(aa) / Math.sqrt(bb);
        if (correlation > maximumCorrelation) maximumCorrelation = correlation;
        if (correlation <= tol) continue;
        const difference: number = bb - aa;
        // The small root of t^2 + ((bb-aa)/ab)t - 1 = 0 avoids
        // a subtraction of nearby values and never needs a squared ratio.
        const twoAb: number = 2 * ab;
        const ad: number = difference < 0 ? -difference : difference;
        const a2: number = twoAb < 0 ? -twoAb : twoAb;
        const maxD: number = ad > a2 ? ad : a2;
        const hypD: number =
          maxD === 0
            ? 0
            : maxD > 1e-150 && maxD < 1e150
              ? Math.sqrt(difference * difference + twoAb * twoAb)
              : Math.hypot(difference, twoAb);
        const denominator: number =
          difference + (difference < 0 ? -1 : 1) * hypD;
        const tangent: number =
          denominator === 0 ? 1 : twoAb / denominator;
        const absT: number = tangent < 0 ? -tangent : tangent;
        const cosine: number =
          absT < 1e150
            ? 1 / Math.sqrt(1 + tangent * tangent)
            : 1 / Math.hypot(1, tangent);
        const sine: number = cosine * tangent;
        for (let r: number = 0; r < height; r++) {
          const x: number = colData[aOff + r]!;
          const y: number = colData[bOff + r]!;
          colData[aOff + r] = cosine * x - sine * y;
          colData[bOff + r] = sine * x + cosine * y;
        }
        const rbOff: number = second * width;
        for (let r: number = 0; r < width; r++) {
          const x: number = rightData[raOff + r]!;
          const y: number = rightData[rbOff + r]!;
          rightData[raOff + r] = cosine * x - sine * y;
          rightData[rbOff + r] = sine * x + cosine * y;
        }
        rotated = true;
      }
    }
    converged = !rotated;
  }
  if (!converged)
    throw new SolverRefusal("exhausted", "singular-matrix: orthogonality sweep budget exhausted");

  const lengths: Float64Array = new Float64Array(width);
  const order: number[] = new Array<number>(width);
  for (let c: number = 0; c < width; c++) {
    const colOff: number = c * height;
    let sumSq: number = 0;
    for (let r: number = 0; r < height; r++) {
      const v: number = colData[colOff + r]!;
      sumSq += v * v;
    }
    let value: number;
    if (sumSq > 1e-280 && sumSq < 1e280) {
      value = Math.sqrt(sumSq);
    } else {
      value = 0;
      for (let r: number = 0; r < height; r++)
        value = Math.hypot(value, colData[colOff + r]!);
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
  const orderedRight: Float64Array = new Float64Array(width * width);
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
      orderedRight[r * width + idx] = rv;
    }
    rightColumns[idx] = rightCol;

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

  let errorNorm: number = 0;
  let originalNorm: number = 0;
  for (let row: number = 0; row < height; row++) {
    const lOff: number = row * width;
    const srcRow: readonly number[] = rows[row]!;
    for (let column: number = 0; column < width; column++) {
      const rOff: number = column * width;
      let reconstructed: number = 0;
      for (let index: number = 0; index < width; index++)
        reconstructed +=
          scaledLeft[lOff +
          index]! * orderedRight[rOff +
          index]!;
      const original: number = scale === 0 ? 0 : srcRow[column]! / scale;
      errorNorm = Math.hypot(errorNorm, reconstructed - original);
      originalNorm = Math.hypot(originalNorm, original);
    }
  }
  const relativeResidual: number =
    originalNorm === 0 ? 0 : errorNorm / originalNorm;
  if (relativeResidual > 8 * tol)
    throw new SolverRefusal(
      "stalled",
      "singular-matrix: measured reconstruction residual exceeds budget",
    );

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
}
