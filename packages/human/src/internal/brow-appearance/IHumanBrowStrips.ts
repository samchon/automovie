import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHumanBrowDraw } from "./IHumanBrowDraw";

/** Card strips of one brow, bound to one skin generation. */
export interface IHumanBrowStrips {
  /** Strip vertices. */
  readonly count: number;

  /** Body vertices the strips read, ascending. */
  readonly vertices: Uint32Array;

  /** Body vertices under each strip vertex, three apiece. */
  readonly corners: Uint32Array;

  /** Barycentric weights of `corners`. */
  readonly weights: Float64Array;

  /** Image coordinates in the side's brow image, two per strip vertex. */
  readonly uvs: Float32Array;

  /** Triangles, three vertices each, wound to face out of the skin. */
  readonly indices: Uint32Array;

  /**
   * Pose the strips on the current skin of the same generation.
   *
   * @param positions Current skin positions, three per vertex, metres; only
   *   `vertices` are read.
   * @param out Buffers to fill, allocated when omitted.
   * @param turn Rotation of the head from rest, when `positions` include it.
   * @returns The filled buffers.
   * @throws {Error} If a strip has collapsed.
   */
  sample(
    positions: ArrayLike<number>,
    out?: IHumanBrowDraw,
    turn?: IAutoMovieQuaternion,
  ): IHumanBrowDraw;
}
