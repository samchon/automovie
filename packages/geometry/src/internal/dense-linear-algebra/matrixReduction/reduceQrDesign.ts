import {
  type IAutoMovieQrDesignBudget,
  type IAutoMovieQrDesignReduction,
} from "@automovie/interface";

import { reduceQrDesigns } from "./reduceQrDesigns";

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
  const result: IAutoMovieQrDesignReduction.IBatch = reduceQrDesigns(
    rows,
    [right],
    budget,
  );
  return {
    rows: result.rows,
    right: result.rights[0]!,
    orthogonalResidualNorm: result.orthogonalResidualNorms[0]!,
    transformedCells: result.transformedCells,
  };
}
