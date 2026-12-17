import type { AutoMovieHumanHairColor } from "@automovie/interface";

import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashShafts } from "./IHumanLashShafts";

/**
 * One side's lashes bound to one skin generation.
 *
 * Geometry depends on the skin and the authored length alone. A colour edit
 * returns a new set sharing the same rows and sampler.
 */
export interface IHumanLashSet {
  /** The wearer's side. */
  side: "left" | "right";

  /** The authored colour of both rows. */
  color: AutoMovieHumanHairColor;

  /**
   * The authored longest upper lash, millimetres.
   *
   * @exclusiveMinimum 0
   * @maximum 15
   */
  length: number;

  /** The upper then the lower row. */
  rows: readonly [IHumanLashRow, IHumanLashRow];

  /** Lashes in both rows. */
  count: number;

  /** Circular-arc pieces per shaft. */
  segments: number;

  /** The body vertices the roots bind, including each shelf corner, ascending. */
  vertices: Uint32Array;

  /**
   * Pose the lashes on the current skin of the same generation.
   *
   * @param positions Current skin positions, three per vertex, metres; only
   *   `vertices` are read.
   * @param out Buffers to fill, allocated when omitted.
   * @returns The filled shafts.
   * @throws {Error} If the positions belong to another generation, the
   *   buffers have the wrong size or a posed root is degenerate.
   */
  sample(
    positions: ArrayLike<number>,
    out?: IHumanLashShafts,
  ): IHumanLashShafts;
}
