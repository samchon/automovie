import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Affine decomposition values returned by the engine's Matrix4 operations. */
export namespace IAutoMovieMatrix4 {
  /**
   * Fresh mutable translation, orientation and scale records extracted from a
   * column-major affine matrix. For finite unsheared inputs with representable
   * column norms, composition reproduces each nonzero basis column to rounding.
   * Sheared inputs have no exact decomposition; their rotation keeps the X axis
   * and the plane of X and Y. Decompose performs no admission and extreme finite
   * components can overflow a column norm.
   *
   * Collapsed columns are completed from surviving axes: two survivors use
   * their right-handed cross product, one uses the shortest-arc rotation from
   * its canonical axis, and no survivors use identity. Tiny nonzero columns are
   * divided by their own length.
   */
  export interface IDecomposeResult {
    /**
     * Matrix translation entries 12..14 in the matrix's destination frame and
     * length unit; world metres for a world transform.
     */
    position: IAutoMovieVector3;

    /**
     * Dimensionless x,y,z,w orientation in the matrix destination frame, of
     * unit length when every column can be normalized.
     */
    rotation: IAutoMovieQuaternion;

    /**
     * Dimensionless lengths of the three basis columns; zero represents a
     * collapsed axis. X is negative where the matrix mirrors, whichever axis was
     * mirrored, because a turn carries one mirror into another.
     */
    scale: IAutoMovieVector3;
  }
}
