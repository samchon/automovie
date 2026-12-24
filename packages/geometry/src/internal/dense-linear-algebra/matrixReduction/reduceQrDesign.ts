import {
  type IAutoMovieQrDesignBudget,
  type IAutoMovieQrDesignReduction,
} from "@automovie/interface";

import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { SolverRefusal } from "../../refusal/SolverRefusal";

/**
 * Compress least-squares rows into an upper-triangular design by streaming
 * Givens rotations.
 *
 * The upper rows and transformed right side keep the objective's variable part.
 * The orthogonal residual norm is its constant part. No normal matrix, rank
 * claim or inverse is formed, so qualify the compressed design before solving.
 *
 * Throws for ragged rows, fewer rows than columns, work beyond the budget or an
 * unrepresentable rotation, cell or residual.
 */
export function reduceQrDesign(
  rows: readonly (readonly number[])[],
  right: readonly number[],
  budget: IAutoMovieQrDesignBudget,
): IAutoMovieQrDesignReduction {
  const rowCount: number = rows.length;
  const width: number = rows[0]?.length ?? 0;
  const stride: number = width + 1;
  const retainedEntries: number = width * stride;
  const work: number = rowCount * width * stride;
  if (width < 1)
    throw new SolverRefusal("missingEvidence", "qr-design: nonempty rows required");
  if (rowCount < width)
    throw new SolverRefusal("singular", "qr-design: fewer rows than columns");
  if (right.length !== rowCount)
    throw new Error("qr-design: one right-hand value per row required");
  if (
    rowCount * width > budget.maxEntries ||
    retainedEntries > budget.maxEntries ||
    work > budget.maxWork
  )
    throw new SolverRefusal("exhausted", "qr-design: work budget exhausted");
  for (let at: number = 0; at < rowCount; at++)
    if (rows[at]!.length !== width)
      throw new Error("qr-design: rectangular rows required");

  const upper: Float64Array = new Float64Array(width * stride);
  const incoming: Float64Array = new Float64Array(stride);
  let orthogonalResidualNorm: number = 0;
  let transformedCells: number = 0;
  for (let at: number = 0; at < rowCount; at++) {
    const srcRow: readonly number[] = rows[at]!;
    for (let c: number = 0; c < width; c++) incoming[c] = srcRow[c]!;
    incoming[width] = right[at]!;
    for (let column: number = 0; column < width; column++) {
      const b: number = incoming[column]!;
      if (b === 0) continue;
      const rowOff: number = column * stride;
      const a: number = upper[rowOff + column]!;
      const norm: number = fastHypot2(a, b);
      if (norm <= 0 || overflowsBinary64(norm))
        throw new SolverRefusal("nonfinite", "qr-design: unrepresentable orthogonal rotation");
      const cosine: number = a / norm;
      const sine: number = b / norm;
      upper[rowOff + column] = norm;
      incoming[column] = 0;
      transformedCells++;
      for (let entry: number = column + 1; entry <= width; entry++) {
        const idx: number = rowOff + entry;
        const first: number = upper[idx]!;
        const second: number = incoming[entry]!;
        const retained: number = cosine * first + sine * second;
        const remaining: number = -sine * first + cosine * second;
        if (
          retained === Infinity ||
          retained === -Infinity ||
          remaining === Infinity ||
          remaining === -Infinity
        )
          throw new SolverRefusal("nonfinite", "qr-design: unrepresentable transformed cell");
        upper[idx] = retained;
        incoming[entry] = remaining;
        transformedCells++;
      }
    }
    orthogonalResidualNorm = fastHypot2(
      orthogonalResidualNorm,
      incoming[width]!,
    );
    if (overflowsBinary64(orthogonalResidualNorm))
      throw new SolverRefusal("nonfinite", "qr-design: unrepresentable orthogonal residual");
  }

  const outRows: number[][] = new Array<number[]>(width);
  const outRight: number[] = new Array<number>(width);
  for (let r: number = 0; r < width; r++) {
    const rowOff: number = r * stride;
    const outRow: number[] = new Array<number>(width);
    for (let c: number = 0; c < width; c++) outRow[c] = upper[rowOff + c]!;
    outRows[r] = outRow;
    outRight[r] = upper[rowOff + width]!;
  }
  return {
    rows: outRows,
    right: outRight,
    orthogonalResidualNorm,
    transformedCells,
  };
}

function fastHypot2(a: number, b: number): number {
  const aa: number = a < 0 ? -a : a;
  const ab: number = b < 0 ? -b : b;
  const max: number = aa > ab ? aa : ab;
  if (max === 0) return 0;
  if (max > 1e-150 && max < 1e150) return Math.sqrt(a * a + b * b);
  return Math.hypot(a, b);
}
