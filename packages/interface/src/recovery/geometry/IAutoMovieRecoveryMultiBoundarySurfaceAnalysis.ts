/** Analyze coherent private surface incidence and complete boundary cycles. */

export namespace IAutoMovieRecoveryMultiBoundarySurfaceAnalysis {
  /**
   * Result of the operation: Analyze coherent private surface incidence and
   * complete boundary cycles.
   */
  export interface IResult {
    /**
     * The directed face incidences of each undirected edge, under its number.
     */
    edges: Map<number, IResultEdgesEntryItem[]>;

    /** Per-vertex neighbour maps used by the source topology and seam traversal. */
    adjacency: Map<number, number>[];

    /**
     * Per-vertex original incident-face ordinals, retained for source-topology
     * checks.
     */
    incident: number[][];

    /**
     * Admitted boundary cycles in deterministic traversal order; each entry
     * retains its own incidence rather than coordinate welding.
     */
    cycles: number[][];

    /** Sum of admitted source-triangle areas, in square millimetres. */
    areaMm2: number;
  }

  /** One element of `edges` of `IResult`. */
  export interface IResultEdgesEntryItem {
    /**
     * Original first endpoint index of this source edge, in the paired source
     * vertex array.
     */
    a: number;
    /**
     * Original second endpoint index of this source edge, in the paired source
     * vertex array.
     */
    b: number;
    /**
     * Original source-triangle ordinal, preserved through observation and
     * subdivision.
     */
    face: number;
  }
}
