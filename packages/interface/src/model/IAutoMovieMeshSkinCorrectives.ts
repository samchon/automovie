import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * What a pose does to a skin beyond the blend of its joints: the folds that a
 * bend presses together are evened out.
 *
 * Every displacement is zero in the rest pose, so the skin at rest keeps its
 * stored positions.
 */
export interface IAutoMovieMeshSkinCorrectives {
  /** The vertices that a fold can move, strictly increasing. */
  moved: number[] | Uint32Array;

  /**
   * The folds. In each pass, a vertex inside several follows the one that works it most in
   * the pose among those that have passes left.
   */
  folds: IAutoMovieMeshSkinCorrectives.IFold[];
}
export namespace IAutoMovieMeshSkinCorrectives {
  /** The bend of one bone to one side. */
  export interface ISwing {
    /** The bone. */
    bone: string;

    /** The bone from which its bend is measured. */
    parent: string;

    /** The direction that bends, in the bone's own frame and of unit length. */
    axis: IAutoMovieVector3;

    /**
     * The side to which it bends, in the parent's frame, of unit length and
     * square to `axis` at rest. A bend to the other side counts as none, and
     * one between by its share to this side.
     */
    toward: IAutoMovieVector3;
  }

  /**
   * One fold: a box of the rest skin and the bends that work it.
   *
   * Each pass moves every vertex of the fold towards the mean of its posed
   * neighbours by the fold's share there. A vertex that is not in `moved` stays
   * where the joints put it.
   */
  export interface IFold {
    /** The middle of the fold on the rest skin, in the mesh's frame. */
    center: IAutoMovieVector3;

    /** Distance from the middle along each axis where the share ends. */
    radius: IAutoMovieVector3;

    /**
     * Part of `radius` along each axis up to which the share is whole. From there it falls
     * smoothly to zero at `radius`.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    plateau: number;

    /**
     * Share of the way to the neighbours' mean at the middle.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    share: number;

    /**
     * Passes over the fold.
     *
     * @type uint32
     * @minimum 1
     */
    passes: number;

    /**
     * The bends that work the fold. The furthest one counts.
     *
     * @minItems 1
     */
    swings: ISwing[];

    /**
     * Turn where the fairing sets in, in radians.
     *
     * @exclusiveMinimum 0
     */
    from: number;

    /** Turn from which the fairing is whole, in radians and above `from`. */
    to: number;
  }
}
