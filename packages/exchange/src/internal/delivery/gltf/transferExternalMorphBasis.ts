import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

/**
 * Solve regularized ridge linear transfer `(T^T T + lambda I) M = T^T S` from
 * an external morph/ARKit/OpenXR blendshape basis `source` (`rows x sourceCols`)
 * onto a target basis `target` (`rows x targetCols`) using `@automovie/geometry`'s
 * `float64` Cholesky ridge solver (`solveRidgeCrossBasisTransfer`).
 *
 * Source: `google/GNM` commit `786bc242b0c37c40009c585baf5de4a3ee1c4539`
 * (`gnm/openxr_to_pca/expression_basis_conversion.py:24-47`, Apache-2.0).
 */
export function transferExternalMorphBasis(input: {
  readonly source: Float64Array;
  readonly target: Float64Array;
  readonly rows: number;
  readonly sourceCols: number;
  readonly targetCols: number;
  readonly lambda: number;
}): Float64Array | null {
  return AutoMovieGeometryDenseLinearAlgebraOperations.solveRidgeCrossBasisTransfer(
    input.source,
    input.target,
    input.rows,
    input.sourceCols,
    input.targetCols,
    input.lambda,
  );
}
