import { refineSubdivisionCage as internalRefineSubdivisionCage } from "../internal/subdivision-limit/refineSubdivisionCage";

/** Shared subdivision limit operations. */
export namespace AutoMovieGeometrySubdivisionLimitOperations {
  export const refineSubdivisionCage = internalRefineSubdivisionCage;
}
