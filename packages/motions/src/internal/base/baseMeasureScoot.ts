import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { slideSeconds } from "../foot-support/shift/slideSeconds";
import { travel as shiftTravel } from "../foot-support/shift/travel";
import { UNWEIGHT as SHIFT_UNWEIGHT } from "../foot-support/shift/UNWEIGHT";

/**
 * Read how long a seated scoot's slide takes and where its seat events fall.
 */
export function baseMeasureScoot(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureScoot,
): IAutoMovieMotionHumanBase.IScootMeasure {
  const by: number = shiftTravel(context.body.measure.thigh, props.by);
  return {
    slide: slideSeconds(by),
    seatOff: SHIFT_UNWEIGHT,
    seatContact: 1 - SHIFT_UNWEIGHT,
  };
}
