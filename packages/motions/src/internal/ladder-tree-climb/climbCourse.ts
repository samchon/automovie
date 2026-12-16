import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring/index";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanBaseSummary } from "../part-composition/prepareHumanBaseSummary";

/** Place the selected public course on the authored climb clock. */
export function climbCourse(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBase.IClimbRoute,
  seconds: number,
): ReturnType<typeof prepareHumanBaseSummary> {
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"climb">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "climb", length: seconds, fixed: true, event: false }],
    });
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  const base: ReturnType<typeof AutoMovieMotionHumanBase.climb<"climb">> =
    AutoMovieMotionHumanBase.climb(context, {
      phases,
      route,
      start: "start",
      end: "end",
    });
  return withContactWarnings(
    prepareHumanBaseSummary<"climb">(context, {
      summaries: [!base.success && base.value !== null
        ? { end: base.value.end, events: (): [] => [] }
        : phases],
      parts: [base],
    }),
    clock,
  );
}
