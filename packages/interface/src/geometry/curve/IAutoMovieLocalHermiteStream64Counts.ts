/**
 * Counters for one yielded local Hermite chunk. The generator allocates a fresh
 * record for each chunk; values describe actual emission, including work
 * preceding a local failure, rather than a certificate of surface regularity.
 */
export interface IAutoMovieLocalHermiteStream64Counts {
  /**
   * Leaves whose first face range starts in this chunk. A leaf continued from
   * an earlier chunk contributes ranges but does not increment this count
   * again.
   */
  cells: number;

  /**
   * Newly appended render vertices, excluding reuse of earlier published
   * indices. Vertices may remain even when their proposed triangle is omitted.
   */
  vertices: number;

  /**
   * Triangles whose published corners are not collinear, appended to this
   * chunk's index array.
   */
  triangles: number;

  /**
   * Candidate triangles whose published metre corners are exactly collinear. A
   * triangle with area is kept, even where that area leaves binary64.
   */
  omittedZeroAreaTriangles: number;

  /**
   * Newly emitted vertices whose analytic cross-product normal has a length of
   * zero or one that overflows binary64; the published normal is [0,0,0].
   */
  unresolvedVertexNormals: number;

  /**
   * Largest error bound of a leaf with a face range in this chunk, in
   * millimetres; zero when no range was accumulated. The bound covers the
   * distance between the leaf's surface and its faces, with the rounding of the
   * published corners.
   */
  maxErrorBoundMm: number;
}
