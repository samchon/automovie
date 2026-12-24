import type { AutoMovieHumanHairColor } from "@automovie/interface";

import type { IHumanBrowHairs } from "./IHumanBrowHairs";

/**
 * One side's brow.
 *
 * The skin and the authored thickness and density shape the hairs. A colour
 * edit returns a new set sharing the same hairs and sampler.
 */
export interface IHumanBrowSet extends IHumanBrowHairs {
  /** The wearer's side. */
  readonly side: "left" | "right";

  /** Authored colour of the hair. */
  readonly color: AutoMovieHumanHairColor;
}
