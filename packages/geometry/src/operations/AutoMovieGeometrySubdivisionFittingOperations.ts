import { refineSubdivisionStencils as internalRefineSubdivisionStencils } from "../internal/subdivision-fitting/refineSubdivisionStencils";

/** Shared subdivision fitting operations. */
export namespace AutoMovieGeometrySubdivisionFittingOperations {
  export const refineSubdivisionStencils = internalRefineSubdivisionStencils;
}
