import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHumanHairPicture } from "../scalp-hair/IHumanHairPicture";
import type { IHumanBrowDraw } from "./IHumanBrowDraw";

/** Cards of one brow, laid on the triangles of the skin under its hairs. */
export interface IHumanBrowCards {
  /** Card vertices. */
  readonly count: number;

  /** Body vertices the cards read, ascending. */
  readonly vertices: Uint32Array;

  /** Body vertex under each card vertex. */
  readonly sources: Uint32Array;

  /** Place in the picture, two per card vertex. */
  readonly uvs: Float32Array;

  /** Triangles, three card vertices each, wound to face out of the skin. */
  readonly indices: Uint32Array;

  /**
   * Pose the cards on the current skin of the same generation.
   *
   * @param positions Current skin positions, three per vertex, metres; only
   *   `vertices` are read.
   * @param out Buffers to fill, allocated when omitted.
   * @param turn Rotation of the head from rest, when `positions` include it.
   * @returns The filled buffers.
   */
  sample(
    positions: ArrayLike<number>,
    out?: IHumanBrowDraw,
    turn?: IAutoMovieQuaternion,
  ): IHumanBrowDraw;

  /**
   * Draw the hairs of every card.
   *
   * @param colors Linear red, green and blue of each hair, none above one.
   */
  draw(colors: ArrayLike<number>): IHumanHairPicture;
}
