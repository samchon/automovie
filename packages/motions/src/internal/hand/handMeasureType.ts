import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { typeTextTiming } from "../device-touch/typeTextTiming";

/**
 * Read how long typing a text takes for this performer: each keystroke's
 * second since the typing starts, from the performer's skill.
 */
export function handMeasureType(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.IMeasureType,
): IAutoMovieMotionHumanHand.ITypeMeasure {
  const timing: ReturnType<typeof typeTextTiming> = typeTextTiming(
    { ...context, params: { keyboard: "", ...props } },
    [...props.text].length,
  );
  return { times: timing.times, duration: timing.duration };
}
