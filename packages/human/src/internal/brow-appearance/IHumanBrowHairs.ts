import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHumanBrowCards } from "./IHumanBrowCards";
import type { IHumanBrowDraw } from "./IHumanBrowDraw";

/** Hairs of one brow, a ribbon each, bound to one skin generation. */
export interface IHumanBrowHairs {
  /** Cards that stand for the hairs in a picture. */
  readonly cards: IHumanBrowCards;

  /** Ribbon vertices. */
  readonly count: number;

  /** Body vertices the hairs read, ascending. */
  readonly vertices: Uint32Array;

  /** Body vertices under each ribbon vertex, three apiece. */
  readonly corners: Uint32Array;

  /** Barycentric weights of `corners`. */
  readonly weights: Float64Array;

  /** Ribbon vertices without skin behind them. */
  readonly missing: number;

  /** Shade of each hair, from 0.43 to 0.96. */
  readonly shades: Float32Array;

  /** Across a hair, then from its root to its tip, two per ribbon vertex. */
  readonly uvs: Float32Array;

  /** Triangles, three vertices each, wound to face out of the skin. */
  readonly indices: Uint32Array;

  /**
   * Pose the hairs on the current skin of the same generation.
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
}
