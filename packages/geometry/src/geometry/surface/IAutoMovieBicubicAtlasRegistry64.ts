import type {
  IAutoMovieBicubicAtlas64,
  IAutoMovieBicubicAtlasTessellation64,
  IAutoMovieCanonicalBoundaryPhase64,
} from "@automovie/interface";

/** Shared edge incidence and mutable totals for one atlas emission. */
export namespace IAutoMovieBicubicAtlasRegistry64 {
  /**
   * Shared per-invocation registries compiled from adaptive patch plans.
   * Emission borrows and updates these maps, sets and summary counters.
   * Preserve the registry instances and their entry identities until the last
   * incident patch is emitted.
   */
  export interface IResult {
    /**
     * Mutable per-tessellation edge registry keyed by authority ID. Incidents
     * share exact phase requests; coordinate equality alone never merges
     * entries.
     */
    edges: Map<string, IAutoMovieBicubicAtlas64.IEdge>;
    /**
     * Boundary equivalence root of every requested boundary point, corners
     * included, to the last patch ordinal that can ask for it. Completing that
     * patch permits releasing the point's cached position and vertices.
     */
    lastUses: Map<string, number>;
    /**
     * Patch-indexed arrays in bottom/right/top/left side order. A missing entry
     * means no retained cell touches that patch side; present entries reference
     * the shared edges map objects.
     */
    patchEdges: (IAutoMovieBicubicAtlas64.IEdge | undefined)[][];
    /**
     * Patch-indexed side occurrences aligned with patchEdges. Missing means no
     * retained side use; present records retain local-to-canonical requests and
     * the interval binding.
     */
    occurrences: (IAutoMovieBicubicAtlas64.IOccurrence | undefined)[][];
    /**
     * Compare admitted normalized phase records and return -1, 0 or 1. Distinct
     * dyadic keys order equal rounded numeric values. Supply phase identities
     * already admitted by the boundary owner.
     */
    comparePhase: (
      a: IAutoMovieCanonicalBoundaryPhase64,
      b: IAutoMovieCanonicalBoundaryPhase64,
    ) => number;
    /**
     * Authority IDs having at least one canonical open atom covered by more than
     * two declared uses. Counts are per atom, so one coarse use against two
     * disjoint fine uses is not automatically overfull.
     */
    excessiveIncidence: Set<string>;
    /**
     * Mutable run totals initialized from planning omissions and coarse
     * retained cells, with zero output vertices/triangles. Emission updates the
     * same record before final publication.
     */
    summary: IAutoMovieBicubicAtlasTessellation64.ISummary;
    /**
     * Mutable zero-based patch indices with at least one omitted region.
     * Initially populated from plan diagnostics other than
     * approximation-unqualified; emission adds later omissions.
     */
    unprocessed: Set<number>;
  }
}
