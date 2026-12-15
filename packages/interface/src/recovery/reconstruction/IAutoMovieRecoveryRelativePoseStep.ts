/**
 * Apply a five-coordinate local step while retaining a rotation and unit t. The
 * first three coordinates are a left rotation vector in radians; the final two
 * are coordinates in the supplied current translation tangent basis.
 */

export namespace IAutoMovieRecoveryRelativePoseStep {
  /**
   * Input `pose` of the operation: Apply a five-coordinate local step while
   * retaining a rotation and unit t.
   */
  export interface IPose {
    /**
     * Row-major 3 by 3 camera rotation in the operation's declared
     * source-to-camera convention.
     */
    rotation: readonly number[];

    /**
     * Camera translation in the operation's admitted reconstruction scale;
     * two-view direction alone has no metric length.
     */
    translation: readonly [number, number, number];
  }

  /**
   * Result of the operation: Apply a five-coordinate local step while retaining
   * a rotation and unit t.
   */
  export interface IResult {
    /**
     * Row-major 3 by 3 camera rotation in the operation's declared
     * source-to-camera convention.
     */
    rotation: number[];
    /**
     * Camera translation in the operation's admitted reconstruction scale;
     * two-view direction alone has no metric length.
     */
    translation: [number, number, number];
  }
}
