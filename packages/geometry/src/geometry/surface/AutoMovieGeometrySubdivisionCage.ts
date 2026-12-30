import type { ISubdivisionCageInput } from "../../internal/subdivision-cage/ISubdivisionCageInput";
import type { ISubdivisionCageMesh } from "../../internal/subdivision-cage/ISubdivisionCageMesh";
import { evaluateSubdivisionCage } from "../../internal/subdivision-cage/evaluateSubdivisionCage";

/** Fit and subdivide general quad control cages on their Catmull-Clark limit surface. */
export namespace AutoMovieGeometrySubdivisionCage {
  export type IInput = ISubdivisionCageInput;
  export type IMesh = ISubdivisionCageMesh;

  /**
   * Fit optional limit-surface targets and perform Catmull-Clark subdivision.
   *
   * @returns Subdivided triangle mesh, per-vertex owners/charts/physical IDs,
   *   extraordinary-vertex & shrinkage diagnostics, and deterministic evaluation counts.
   */
  export function evaluate(input: IInput): IMesh {
    return evaluateSubdivisionCage(input);
  }
}
