import { fitSubdivisionDomain as internalFitSubdivisionDomain } from "../internal/subdivision-fitting/fitSubdivisionDomain";
import { fitSubdivisionRegions as internalFitSubdivisionRegions } from "../internal/subdivision-fitting/fitSubdivisionRegions";
import { refineSubdivisionStencils as internalRefineSubdivisionStencils } from "../internal/subdivision-fitting/refineSubdivisionStencils";
import { subdivisionBendingRows as internalSubdivisionBendingRows } from "../internal/subdivision-fitting/subdivisionBendingRows";

/** Shared subdivision fitting operations. */
export namespace AutoMovieGeometrySubdivisionFittingOperations {
  export const refineSubdivisionStencils = internalRefineSubdivisionStencils;
  /**
   * Fit a manifold quad crop to authored limit points after two refinements.
   *
   * Supply finite cage-local controlling positions and optional finite limit
   * targets in metres, dense anchor flags and safe integer source-face
   * ordinals. Anchor rows constrain the source controls. A limit target
   * constrains the corresponding refined limit point. Coarse controls and fine
   * detail compose on the same refinement identities.
   *
   * The support collar and the refined surface outside the region stay fixed.
   * Active limit targets along unsupported interior creases are refused. Output
   * contains the generating level, solved coarse controls and largest local
   * equality residual. The caller checks the resulting shape and poses.
   *
   * @throws Error for invalid geometry or constraints, incomplete solves or
   *   unrepresentable fitted values.
   */
  export const fitSubdivisionDomain = internalFitSubdivisionDomain;

  /**
   * Fit disjoint source-face regions and compose their deltas on the joined
   * cage.
   *
   * The requested refinement level is a whole number from 2 through 6 and
   * defaults to 2. Each nonempty region names a disjoint set of source faces,
   * with finite samples and limit targets in cage-local metres. All constraint
   * vertices must belong to the region. An empty list uniformly refines the
   * original cage and returns zero fitting residual.
   *
   * Four edge-adjacent rings support each local solve. The support collar and
   * shared boundaries stay anchored. Globally refined topology, source-face
   * parameters and indexed UVs retain their identities. The result includes the
   * largest local equality residual. The caller checks the resulting shape,
   * intersections and poses.
   *
   * @throws Error for invalid depths, geometry or regions, incomplete fits or
   *   unrepresentable fitted coordinates and residuals.
   */
  export const fitSubdivisionRegions = internalFitSubdivisionRegions;

  /**
   * Build sparse frozen-metric bending rows for a quad level.
   *
   * Split every quad on diagonal 0–2. Cotangent stiffness, barycentric area
   * mass and one common energy normalization define the frozen metric. A
   * degenerate triangle or a vertex with no positive area raises an error. Each
   * returned map holds the source vertex coefficients of one row.
   */
  export const subdivisionBendingRows = internalSubdivisionBendingRows;
}
