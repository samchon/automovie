import type {
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanTargetGrid,
} from "@automovie/interface";

import { STOP_PLACE } from "./STOP_PLACE";
import { WAVE_PLACE } from "./WAVE_PLACE";

/**
 * The named place of a gesture whose stroke varies by the repeat's own offset
 * (`gestureStroke.IInput.vary`): the wave's and the stop palm's, each one place
 * for the whole stroke.
 * Parameter kind: The gesture.
 * Returns: The place the stroke's variation is read on; none for a kind whose
 * stroke does not vary.
 */
export function namedPlace(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
): IAutoMovieMotionHumanTargetGrid.Place | undefined {
  return kind === "wave"
    ? WAVE_PLACE
    : kind === "stopPalm"
      ? STOP_PLACE
      : undefined;
}
