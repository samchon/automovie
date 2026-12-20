import { evaluateSubdivisionStencilTable as internalEvaluateSubdivisionStencilTable } from "../internal/subdivision-limit/evaluateSubdivisionStencilTable";
import { refineSubdivisionCage as internalRefineSubdivisionCage } from "../internal/subdivision-limit/refineSubdivisionCage";

/** Shared subdivision limit operations. */
export namespace AutoMovieGeometrySubdivisionLimitOperations {
  export const refineSubdivisionCage = internalRefineSubdivisionCage;
  /**
   * Evaluate a stencil table's refined positions and optional normals.
   *
   * Writes packed local-metre positions into `outPositions`; when `outNormals`
   * is supplied, writes area-weighted unit normals of the evaluated refined
   * mesh. The multiply is deterministic, allocation-free after the table is
   * compiled and has fixed topology for every cage edit.
   *
   * @param table Table compiled by {@link refineSubdivisionCage}.
   * @param cagePositions Packed cage XYZ in metres.
   * @param outPositions Caller buffer for refined positions.
   * @param outNormals Optional caller buffer for refined normals.
   */
  export const evaluateSubdivisionStencilTable = internalEvaluateSubdivisionStencilTable;
}
