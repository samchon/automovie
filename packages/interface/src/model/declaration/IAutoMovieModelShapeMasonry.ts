/**
 * A wall of blocks laid in courses, centred at the local origin, whose blocks in
 * one place can break off one by one.
 *
 * Every second course is shifted by half a block, as Blender's brick texture
 * lays its rows, and the blocks at the ends and the top are cut to the wall. A
 * loose block is a solid of its own. The rest of its course is one solid on each
 * side, and courses without a loose block are one solid together.
 *
 * It is the lattice of a `pattern` with a box for its element and `[0, -0.5]` for its
 * shifts, whose blocks that hold together are joined into as few solids as they
 * fill. Another bond, another element or another outline is a `pattern`.
 */
export interface IAutoMovieModelShapeMasonry {
  /** Discriminator. */
  type: "masonry";

  /**
   * Full length along local X, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Full height along local Y, metres.
   *
   * @exclusiveMinimum 0
   */
  height: number;

  /**
   * Full thickness along local Z, which is one block, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;

  /** The size of a whole block. */
  block: IAutoMovieModelShapeMasonry.IBlock;

  /** Where the blocks are loose. */
  loose: IAutoMovieModelShapeMasonry.ILoose;
}
export namespace IAutoMovieModelShapeMasonry {
  /** A block's face, its joints included. */
  export interface IBlock {
    /**
     * Length along the course, metres.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Height of a course, metres. Courses are laid from the lower edge up.
     *
     * @exclusiveMinimum 0
     */
    height: number;
  }

  /**
   * A rectangle on the wall's face. A block is loose when the centre of its face
   * lies in it or on its edge.
   */
  export interface ILoose {
    /** The rectangle's middle along local X, metres. */
    x: number;

    /**
     * Its lower edge above the wall's, metres.
     *
     * @minimum 0
     */
    bottom: number;

    /**
     * Its width, metres.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Its height, metres.
     *
     * @exclusiveMinimum 0
     */
    height: number;
  }
}
