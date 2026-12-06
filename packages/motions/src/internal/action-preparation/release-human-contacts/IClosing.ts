import type { AutoMovieHumanLimb } from "@automovie/interface";

import type { IClosingSpan } from "./IClosingSpan";

/**
 * A limb closed by a track over a span of the motion.
 */
export interface IClosing {
  /** The limb's channel. */
  channel: AutoMovieHumanLimb;

  /** The span, ratios of the motion's end. */
  span: IClosingSpan;
}
