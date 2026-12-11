import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";

/** Place the selected public course on the authored climb clock. */
export function climbCourse(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBase.IClimbRoute,
  seconds: number,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const phases: IAutoMovieMotionHumanPhases<"start" | "climb" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "climb", length: seconds, fixed: true, event: false }],
    });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.climb(context, {
      phases,
      route,
      start: "start",
      end: "end",
    }),
    parts: [],
  });
}
