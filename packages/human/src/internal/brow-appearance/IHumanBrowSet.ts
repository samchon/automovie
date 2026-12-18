import type { AutoMovieHumanHairColor } from "@automovie/interface";

import type { IHumanBrowStrips } from "./IHumanBrowStrips";

/**
 * One side's brow.
 *
 * Only the skin and the authored thickness shape the strips. A colour or
 * density edit returns a new set sharing the same strips and sampler.
 */
export interface IHumanBrowSet extends IHumanBrowStrips {
  /** The wearer's side. */
  readonly side: "left" | "right";

  /** Authored colour of the hair. */
  readonly color: AutoMovieHumanHairColor;

  /**
   * Authored density, which thins the hairs drawn on the strips.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly density: number;
}
