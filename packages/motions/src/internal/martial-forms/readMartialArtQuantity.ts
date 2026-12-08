import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { MARTIAL_ART_RANGES } from "./MARTIAL_ART_RANGES";

/**
 * One martial-art quantity for this performer and take
 * (`MARTIAL_ART_RANGES`), read at the skill with its style and scatter.
 */
export function readMartialArtQuantity(
  context: IAutoMovieMotionHumanActionContext,
  key: keyof typeof MARTIAL_ART_RANGES,
): number {
  return AutoMovieMotionHumanVariation.quantity(context, {
    range: MARTIAL_ART_RANGES[key],
  }).value;
}
