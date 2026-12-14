import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_TIMING_PAUSES } from "../../authored-motion-timing/HUMAN_TIMING_PAUSES";
import { humanTimingTransport } from "../../partner-contact/humanTimingTransport";
import type { IHumanNeckLoopCourse } from "./IHumanNeckLoopCourse";
import type { IHumanOverHeadMeasure } from "./IHumanOverHeadMeasure";
import { prepareHumanNeckLoopCourse as course } from "./prepareHumanNeckLoopCourse";
import { prepareNeckLoopBearing } from "./prepareNeckLoopBearing";

/** Measure the prepared passage on the same displayed entry and recipient. */
export function measureHumanReachNeckLoop(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPlaceOverHead.IMeasure,
): IAutoMovieResult<IHumanOverHeadMeasure, IAutoMovieMotionError, null> {
  return course<IHumanOverHeadMeasure>(context, props, (route: IHumanNeckLoopCourse) => {
    const lifted: number = humanTimingTransport(route.path.lengths[0]!);
    const placed: number = lifted + humanTimingTransport(route.lowering);
    const value: IHumanOverHeadMeasure = { lifted, placed, release: placed + HUMAN_TIMING_PAUSES.brief };
    const held: ReturnType<typeof prepareNeckLoopBearing> =
      prepareNeckLoopBearing(context, props, route, value, value.release);
    return held.success ? { ...held, value } : held;
  });
}
