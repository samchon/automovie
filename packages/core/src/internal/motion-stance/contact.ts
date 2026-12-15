import type { IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieCoreMotionFoothold } from "../../motion/evaluation/AutoMovieCoreMotionFoothold";
import type { IContact } from "./IContact";

/** Return the accepted position and normal that stride reads. */
export function contact(
  foothold: AutoMovieCoreMotionFoothold.IFoothold,
): IAutoMovieResult.ISuccess<IContact, never> {
  return {
    success: true,
    value: { position: foothold.position, normal: foothold.normal },
  };
}
