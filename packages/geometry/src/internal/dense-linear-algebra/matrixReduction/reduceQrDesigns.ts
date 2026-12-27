import {
  type IAutoMovieQrDesignBudget,
  type IAutoMovieQrDesignReduction,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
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
export function reduceQrDesigns(
  rows: readonly (readonly number[])[],
  rights: readonly (readonly number[])[],
  budget: IAutoMovieQrDesignBudget,
): IAutoMovieQrDesignReduction.IBatch {
  const rowCount: number = rows.length;
  const width: number = rows[0]?.length ?? 0;
  const fields: number = rights.length;
  const stride: number = width + fields;
  const retainedEntries: number = width * stride;
  const work: number = rowCount * width * stride;
  if (width < 1)
    throw new SolverRefusal("missingEvidence", "qr-design: nonempty rows required");
  if (rowCount < width)
    throw new SolverRefusal("singular", "qr-design: fewer rows than columns");
  if (
    !fields ||
    rights.some((right: readonly number[]): boolean => right.length !== rowCount)
  )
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
  const orthogonalResidualNorms: number[] = new Array<number>(fields).fill(0);
  const ends: Uint32Array = new Uint32Array(width);
  let transformedCells: number = 0;
  for (let at: number = 0; at < rowCount; at++) {
    const srcRow: readonly number[] = rows[at]!;
    let end: number = 0;
    for (let c: number = 0; c < width; c++) {
      incoming[c] = srcRow[c]!;
      if (!Object.is(incoming[c], 0)) end = c + 1;
    }
    for (let f: number = 0; f < fields; f++)
      incoming[width + f] = rights[f]![at]!;
    for (let column: number = 0; column < end; column++) {
      const b: number = incoming[column]!;
      if (b === 0) continue;
      const rowOff: number = column * stride;
      const a: number = upper[rowOff + column]!;
      const norm: number = hypotBinary64(a, b);
      if (norm <= 0 || overflowsBinary64(norm))
        throw new SolverRefusal("nonfinite", "qr-design: unrepresentable orthogonal rotation");
      const cosine: number = a / norm;
      const sine: number = b / norm;
      upper[rowOff + column] = norm;
      incoming[column] = 0;
      transformedCells++;
      // The unseen tails of both design rows contain only positive zeros.
      // A rotation with nonnegative cosine preserves both of those zeros.
      end = Math.max(end, ends[column]!);
      ends[column] = end;
      for (let offset: number = column + 1; offset < end + fields; offset++) {
        const entry: number = offset < end ? offset : width + (offset - end);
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
    for (let f: number = 0; f < fields; f++) {
      const norm: number = hypotBinary64(
        orthogonalResidualNorms[f]!,
        incoming[width + f]!,
      );
      if (overflowsBinary64(norm))
        throw new SolverRefusal("nonfinite", "qr-design: unrepresentable orthogonal residual");
      orthogonalResidualNorms[f] = norm;
    }
  }

  const outRows: number[][] = new Array<number[]>(width);
  const outRights: number[][] = Array.from(
    { length: fields },
    (): number[] => new Array<number>(width),
  );
  for (let r: number = 0; r < width; r++) {
    const rowOff: number = r * stride;
    const outRow: number[] = new Array<number>(width);
    for (let c: number = 0; c < width; c++) outRow[c] = upper[rowOff + c]!;
    outRows[r] = outRow;
    for (let f: number = 0; f < fields; f++)
      outRights[f]![r] = upper[rowOff + width + f]!;
  }
  return {
    rows: outRows,
    rights: outRights,
    orthogonalResidualNorms,
    transformedCells,
  };
}
