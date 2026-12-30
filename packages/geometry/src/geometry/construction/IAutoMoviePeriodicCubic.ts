/**
 * The existing periodic cubic's value reader and a local outward range.
 * The cyclic tridiagonal `1, 4, 1` system is solved directly in `O(m)` via
 * Unser's two-pass recursive inverse filter (`z = sqrt(3) - 2`). Range
 * conversion encloses that computed reader, not an exact solution of the
 * infinite-precision cyclic equations or tight extrema.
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
