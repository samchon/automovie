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
   * An edge that does not join exactly two faces is a crease. Only the named
   * vertices are pinned, and an edge between two of them still smooths.
   *
   * @returns Subdivided triangle mesh, per-vertex owners/charts/physical IDs,
   *   extraordinary-vertex & shrinkage diagnostics, and deterministic evaluation counts.
   * @throws RangeError for an empty cage, a negative or fractional level, a
   *   face with an unknown vertex, owners, charts or targets that do not match
   *   the vertices, or positions beyond the representable range.
   */
  export function evaluate(input: IInput): IMesh {
    return evaluateSubdivisionCage(input);
  }
}
