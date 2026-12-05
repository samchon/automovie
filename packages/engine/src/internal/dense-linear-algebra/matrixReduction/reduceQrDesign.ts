import {
  type IAutoMovieQrDesignBudget,
  type IAutoMovieQrDesignReduction,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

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
  const width: number = rows[0]?.length ?? 0;
  const retainedEntries: number = width * (width + 1);
  const work: number = rows.length * width * (width + 1);
  if (
    width < 1 ||
    rows.length < width ||
    right.length !== rows.length ||
    rows.length * width > budget.maxEntries ||
    retainedEntries > budget.maxEntries ||
    work > budget.maxWork
  )
    throw new Error("qr-design: rectangular rows and bounded work required");
  for (const row of rows)
    if (row.length !== width)
      throw new Error("qr-design: rectangular rows required");
  const upper: number[][] = Array.from({ length: width }, (): number[] =>
    new Array<number>(width + 1).fill(0),
  );
  let orthogonalResidualNorm: number = 0;
  let transformedCells: number = 0;
  for (let at: number = 0; at < rows.length; at++) {
    const incoming: number[] = [...rows[at]!, right[at]!];
    for (let column: number = 0; column < width; column++) {
      const b: number = incoming[column]!;
      if (b === 0) continue;
      const a: number = upper[column]![column]!;
      const norm: number = Math.hypot(a, b);
      if (norm <= 0 || AutoMovieEngineMath.overflowsBinary64(norm))
        throw new Error("qr-design: unrepresentable orthogonal rotation");
      const cosine: number = a / norm;
      const sine: number = b / norm;
      for (let entry: number = column; entry <= width; entry++) {
        const first: number = upper[column]![entry]!;
        const second: number = incoming[entry]!;
        const retained: number = cosine * first + sine * second;
        const remaining: number = -sine * first + cosine * second;
        if (
          AutoMovieEngineMath.overflowsBinary64(retained) ||
          AutoMovieEngineMath.overflowsBinary64(remaining)
        )
          throw new Error("qr-design: unrepresentable transformed cell");
        upper[column]![entry] = retained;
        incoming[entry] = remaining;
        transformedCells++;
      }
      incoming[column] = 0;
    }
    orthogonalResidualNorm = Math.hypot(
      orthogonalResidualNorm,
      incoming[width]!,
    );
    if (AutoMovieEngineMath.overflowsBinary64(orthogonalResidualNorm))
      throw new Error("qr-design: unrepresentable orthogonal residual");
  }
  return {
    rows: upper.map((row: number[]): number[] => row.slice(0, width)),
    right: upper.map((row: number[]): number => row[width]!),
    orthogonalResidualNorm,
    transformedCells,
  };
}
