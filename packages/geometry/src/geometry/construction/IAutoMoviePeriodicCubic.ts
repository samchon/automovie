/**
 * The existing periodic cubic's value reader and a local outward range.
 * The cyclic system's diagonal is twice the sum of its row, so each Jacobi
 * sweep at least halves the error and 64 sweeps end below binary64 rounding. Range conversion encloses that computed reader, not an exact
 * solution of the infinite-precision cyclic equations or tight extrema.
 */
export namespace IAutoMoviePeriodicCubic {
  /** One preparation shared by value reads and optional range admission. */
  export interface IPrepared {
    /** Existing periodic value at a phase in radians; controls remain unchanged. */
    at(psi: number): number;

    /**
     * Finite outward bounds for every finite phase; throws when arithmetic
     * cannot certify them.
     */
    range(): readonly [number, number];
  }
}
