/** Callable source preparation for repeated clipped region queries. */

export namespace IAutoMovieRecoveryEventRegionSource {
  /** Result of the operation: Prepare source rank and original incidence once. */
  export interface IResult {
    /** Original vertex population size. */
    size: number;

    /** Original physical rank per source face, encoded as zero, one or two. */
    ranks: Uint8Array;

    /** Original triangle ordinals that repeat a declared face incidence. */
    duplicate: Set<number>;

    /**
     * Original triangle ordinals with fewer than three distinct declared
     * corners.
     */
    collapsed: Set<number>;

    /** Declared original edge incidence key to original face-use count. */
    sourceEdges: Map<string, number>;

    /** Maps original vertices into the selected raw or canonical address space. */
    address: (vertex: number) => number;

    /** Forms a deterministic unordered vertex pair key. */
    pair: (a: number, b: number) => string;
  }
}
