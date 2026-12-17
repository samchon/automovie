import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { gesturePrepareStroke } from "../../gesture/gesturePrepareStroke";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";

/** Bind the measured stroke once per paced attempt. Its part already owns all stroke events. */
export function compileGestureStroke(
  context: IAutoMovieMotionHumanActionContext,
  request: IAutoMovieMotionHumanGesture.IParams,
  interrupts: IAutoMovieMotionHumanPreparedCuts,
): ReturnType<typeof prepareHumanAuthoringResult> {
  const fit: ReturnType<typeof gesturePrepareStroke> = gesturePrepareStroke(
    context,
    request,
  );
  if (!fit.success) return fit;
  const stroke: IAutoMovieMotionHumanGesture.IPreparedStroke = fit.value;
  const bound: ReturnType<typeof stroke.bind> = stroke.bind(stroke.phases);
  if (!bound.success) return withContactWarnings(bound, fit);
  const motion: IAutoMovieMotionHumanGesture.IBoundStroke = bound.value;
  return withContactWarnings(prepareHumanAuthoringResult(context, {
    phases: { ...stroke.phases, events: (): never[] => [] },
    base: motion.part,
    parts: [],
    overlay: true,
    interrupts,
    ...(motion.balanceWindow === undefined ? {} : { balanceWindow: motion.balanceWindow }),
  }), fit, bound);
}
