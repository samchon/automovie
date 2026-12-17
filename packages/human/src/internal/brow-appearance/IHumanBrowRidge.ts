import type { AutoMovieCorePchip64 } from "@automovie/core";

import type { IHumanBrowAnchor } from "./IHumanBrowAnchor";

/** Anterior orbital ridge from the inner canthus to the brow's tail. */
export interface IHumanBrowRidge {
  /** Ridge above the medial canthus. */
  readonly medial: IHumanBrowAnchor;

  /** Outermost continuous support after the lateral canthus. */
  readonly tail: IHumanBrowAnchor;

  /** Shape-preserving height through measured orbital sections. */
  readonly height: AutoMovieCorePchip64;

  /** Depth of the eye rotation centre in metres. */
  readonly front: number;
}
