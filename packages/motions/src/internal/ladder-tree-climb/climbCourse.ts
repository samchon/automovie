import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanPhases, AutoMovieMotionHumanAuthoring, AutoMovieMotionHumanBase } from "../../authoring/index";

/** Place the selected public course on the authored climb clock. */
export function climbCourse(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBase.IClimbRoute,
  seconds: number,
): IAutoMovieMotionHumanPrepared {
  const phases: IAutoMovieMotionHumanPhases<"start" | "climb" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "climb", length: seconds, fixed: true, event: false }],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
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
