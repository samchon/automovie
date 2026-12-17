import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { GESTURE_INTERRUPTS } from "../human-gesture/GESTURE_INTERRUPTS";
import { compileGestureStroke } from "../motion-compiler/composition/compileGestureStroke";
import { preparePacedHumanPhases } from "../phase-clock/preparePacedHumanPhases";

/**
 * Prepare a gesture on the entry support or over a carrier.
 */
export function everydayGesture(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGesture.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return preparePacedHumanPhases(
    context,
    (
      paced: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGesture.IParams>,
    ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =>
      // The shared table keeps its identity in every occurrence.
      compileGestureStroke(paced, paced.params, GESTURE_INTERRUPTS),
  );
}
