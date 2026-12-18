/**
 * One material point of a drawn surface, which keeps its identity while the
 * surface moves, bends or is hidden.
 *
 * The point is the barycentric mean of one triangle's posed corners, so a later
 * frame places it without searching for it again. It stays valid only on the
 * connectivity it was taken from: a surface that is cut, remeshed or replaced
 * has another `topology`, and its old points have no place on it.
 */
export interface IAutoMovieDrawnSurfacePoint {
  /** Inspection path of the drawn object the point belongs to. */
  path: string;

  /**
   * `sha256:` digest of the object's vertex count and triangle indices. An
   * object without an index states no connectivity, so its stored vertex
   * positions are digested instead.
   *
   * @pattern ^sha256:[0-9a-f]{64}$
   */
  topology: string;

  /**
   * Position in the object's index buffer of the triangle's first corner, or
   * its first vertex in an object without an index.
   *
   * @minimum 0
   * @multipleOf 1
   */
  corner: number;

  /** Weights of the triangle's three corners in stored order; they sum to 1. */
  barycentric: [number, number, number];
}
