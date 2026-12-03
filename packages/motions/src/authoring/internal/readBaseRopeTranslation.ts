import type { IAutoMovieVector3 } from "@automovie/interface";

import type { BaseRopeTranslationMotion as Motion } from "./BaseRopeTranslationMotion";
import {
  HUMAN_BASE_ROPE_TRANSLATION_VELOCITY as VELOCITY,
} from "./HUMAN_BASE_ROPE_TRANSLATION_VELOCITY";

/** Only the prepared affine motion certifies translation between film times. */
export function readBaseRopeTranslation(motion: Motion | undefined): IAutoMovieVector3 | undefined {
  return (motion as (Motion & { [VELOCITY]?: IAutoMovieVector3 }) | undefined)?.[VELOCITY];
}
