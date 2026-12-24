import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModel } from "../../model/IAutoMovieModel";
import type { IAutoMovieSceneNode } from "../../scene/IAutoMovieSceneNode";

/**
 * One generated visible block of world mass and its support footprint.
 *
 * Built by `AutoMovieGeometryWorld.block` from a base point at the bottom centre
 * and a positive size. The block is never rotated, so `bounds` is exact.
 * `AutoMovieGeometryWorld.assertPlacements` refuses two blocks whose bounds
 * overlap with positive volume, a block whose footprint does not rest on a
 * declared surface, and a route crossing a block.
 *
 * @todo Waits for the compiler to read a scene's surroundings from one root
 *   that lists placed models and surfaces. Then that one root replaces this
 *   type.
 */
export interface IAutoMovieWorldBlock {
  /**
   * Stable block identity, also used as the node id and, under the runtime
   * model namespace, as the model id.
   */
  id: string;

  /** What the author calls the block, such as a wall. No program reads it. */
  kind: string;

  /**
   * Skeletonless box model group to register with the scene: one centred `box`
   * part of the block's width, height and depth in meters, wearing one opaque
   * dielectric material named `structure` decoded from the sRGB color.
   */
  model: IAutoMovieModel;

  /**
   * Static scene node citing `model.id`, translated to the box centre with
   * identity rotation and scale.
   */
  node: IAutoMovieSceneNode;

  /** Exact axis-aligned occupied world volume, in meters. */
  bounds: IAutoMovieWorldBlock.IBounds;
}

/** Grounded block constructor inputs paired with its generated scene artifacts. */
export namespace IAutoMovieWorldBlock {
  /**
   * Build a box model group, placed node and bounds from a grounded base and
   * size.
   *
   * Inputs are borrowed during construction; the returned model, node and
   * corner vectors are newly allocated. Each computed bound span must be
   * positive and representable at the block's placed coordinates.
   */
  export interface IInput {
    /**
     * Nonblank block and node identity. The model identity uses the compiler's
     * runtime model namespace.
     */
    id: string;
    /** What the author calls the block; copied to the result. */
    kind: string;
    /**
     * Finite world position in metres at the bottom center. Box placement
     * raises Y by half the height and centers XZ on this point.
     */
    base: IAutoMovieVector3;
    /**
     * Positive finite width, height and depth in metres along world X, Y and Z.
     * Typed vector completeness is a premise; the constructor checks enumerated
     * values.
     */
    size: IAutoMovieVector3;
    /**
     * Six-digit #RRGGBB sRGB string, case-insensitive. Invalid syntax throws
     * before construction; the shared decoder converts it to linear material
     * color.
     *
     * @pattern ^#[0-9A-Fa-f]{6}$
     */
    color: string;
  }

  /** The `bounds` of `IAutoMovieWorldBlock`. */
  export interface IBounds {
    /** Lowest corner: the base less half the width and depth, at base height. */
    min: IAutoMovieVector3;

    /** Highest corner: the base plus half the width and depth, plus the height. */
    max: IAutoMovieVector3;
  }
}
