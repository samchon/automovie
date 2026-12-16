import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRayPlates } from "../../limbs/nails/IHumanRayPlates";

/** One hand's digit measurements before side reflection. */
export interface IHumanHandTerminals {
  /** Direction across the fingers whose cross with the distal axis is palmar. */
  readonly across?: AutoMovieVector3Tuple;
  /** Plates in thumb-to-little order. */
  readonly nails?: IHumanRayPlates;
}
