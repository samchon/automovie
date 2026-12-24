import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieRecoveryObservedMeshTopology } from "../observation/IAutoMovieRecoveryObservedMeshTopology";
import type { IAutoMovieRecoveryIndexedCrease } from "../reconstruction/IAutoMovieRecoveryIndexedCrease";
import type { IAutoMovieRecoveryFeatureChartCuts } from "./IAutoMovieRecoveryFeatureChartCuts";

/**
 * Subdivide colliding feature edges using the unchanged exact midpoint
 * arithmetic.
 */

export namespace IAutoMovieRecoveryFeatureChartCutsSubdivide {
  /**
   * Result of the operation: Subdivide colliding feature edges using the
   * unchanged exact midpoint arithmetic.
   */
  export interface IResult {
    /**
     * Physical vertex positions in the registered millimetre chart, aligned
     * with the supplied triangle indices.
     */
    vertices: Readonly<AutoMovieVector3Tuple>[];

    /** Physical incidence identities aligned with the current vertex array. */
    physical: string[];

    /**
     * Directed halfedge occurrences retained in actual source-cell traversal
     * order.
     */
    occurrences: string[];

    /**
     * Admitted new boundary vertices with original edge identities and explicit
     * interpolation fractions.
     */
    insertions: IAutoMovieRecoveryFeatureChartCuts.IResult["insertions"];

    /**
     * Observed admission failures and qualification limits in production order;
     * an empty array adds no extra certificate.
     */
    diagnostics: string[];

    /**
     * Reported upper displacement introduced by admitted source-chart
     * subdivision, in millimetres.
     */
    observationDisplacementUpperMm: number;

    /**
     * Oriented triangle vertex-index triples addressing the paired position
     * array; indices are not control IDs.
     */
    triangles: [number, number, number][];

    /**
     * Ownership registry binding retained domain or generated fragment
     * identities to their declared source-free owners.
     */
    owners: number[];

    /** Original source-triangle ordinal for each subdivided triangle. */
    parents: number[];

    /**
     * Crease-edge registry after required edge subdivision, retaining original
     * feature ownership, under the number of each edge.
     */
    expanded: Map<number, IAutoMovieRecoveryIndexedCrease>;

    /**
     * Topology of the subdivided observation mesh before chart-local
     * extraction.
     */
    subdivided: IAutoMovieRecoveryObservedMeshTopology;
  }
}
