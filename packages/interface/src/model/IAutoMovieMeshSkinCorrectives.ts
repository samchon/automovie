import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * A learned network that moves a skin's rest vertices by its pose.
 *
 * The network reads each input joint's rotation from its parent less the
 * template's own, as the first two columns of the matrix less the identity's.
 * One hidden layer of rectified units turns those numbers into one
 * displacement per template vertex. The skin takes them by its place on the
 * template, less the displacements at its rest pose, and is then blended by its
 * joints. The skin at rest therefore keeps its stored positions.
 *
 * The template belongs to the network, so skins of any shape share it and its
 * displacements in metres. Only `joints`, `swings`, `turns` and the vertex
 * lists belong to one skin.
 *
 * Reference: NVIDIA SOMA-X (01ab5b5, Apache-2.0), `soma/correctives_model.py`,
 * `CorrectivesMLP.forward`.
 */
export interface IAutoMovieMeshSkinCorrectives {
  /** The network and the template it was trained on. */
  network: IAutoMovieMeshSkinCorrectives.INetwork;

  /** The joints the network reads, in its own order. */
  joints: IAutoMovieMeshSkinCorrectives.IJoint[];

  /**
   * Bones the network reads without their twist from their parent, for a bone
   * that carries a twist the template leaves to the next joint.
   */
  swings: IAutoMovieMeshSkinCorrectives.ISwing[];

  /**
   * The turn from the template's bind pose to this skin's rest pose, a unit
   * quaternion `[x, y, z, w]` per blend slot of the network's template.
   */
  turns: number[];

  /** The skin vertices the network can move, strictly increasing. */
  moved: number[] | Uint32Array;

  /** Three template vertices per moved vertex, the triangle it lies on. */
  corners: number[] | Uint16Array;

  /** Barycentric shares scaled by transfer confidence, laid out as `corners`.
   * The remaining share up to one follows the uncorrected skin.
   */
  shares: number[] | Float32Array;

  /**
   * Where each moved vertex's reflection across z = 0 lies on the template.
   *
   * A trained network bends the two sides of a symmetric body differently. A
   * skin that gives this takes the mean of what the pose does to the vertex and
   * of what the reflected pose does to its reflection, reflected back. A
   * reflected pose then gives exactly the reflected skin. The skin's rest bones
   * must be their own reflection.
   */
  reflection?: IAutoMovieMeshSkinCorrectives.IPlaces;
}
export namespace IAutoMovieMeshSkinCorrectives {
  /** Places on the template, one per moved vertex, as `corners` and `shares`. */
  export interface IPlaces {
    /** Three template vertices per place. */
    corners: number[] | Uint16Array;

    /** Their shares. All are zero where the network leaves the place alone. */
    shares: number[] | Float32Array;
  }

  /** One input joint:`before * inverse(parent) * bone * after`, of world rotations. */
  export interface IJoint {
    /** The bone that carries the joint. */
    bone: AutoMovieHumanoidBone;

    /** The bone that carries the joint's parent. */
    parent: AutoMovieHumanoidBone;

    /** The rotation applied on the left. */
    before: IAutoMovieQuaternion;

    /** The rotation applied on the right. */
    after: IAutoMovieQuaternion;
  }

  /** One bone read without its twist. */
  export interface ISwing {
    /** The bone. */
    bone: AutoMovieHumanoidBone;

    /** The bone its twist is measured from. */
    parent: AutoMovieHumanoidBone;

    /** The twist's axis in the bone's own frame, of unit length. */
    axis: IAutoMovieVector3;
  }

  /**
   * The network's two sparse layers and its template's blend weights.
   *
   * Each sparse table lists row `i` at `starts[i]` up to `starts[i + 1]`.
   */
  export interface INetwork {
    /** Vertices of the template. */
    vertices: number;

    /** Per hidden unit, the inputs it reads and their weights. */
    hidden: IRows;

    /**
     * Per hidden unit, the components it moves, three per template vertex,
     * and by how many metres.
     */
    output: IRows;

    /** Per template vertex, its blend slots and their weights. */
    blend: IRows;
  }

  /** A sparse matrix by rows. */
  export interface IRows {
    /** Where each row starts, with one end more. */
    starts: Uint32Array;

    /** The column of each stored entry. */
    columns: Uint32Array;

    /** The stored entries. */
    values: Float32Array;
  }
}
