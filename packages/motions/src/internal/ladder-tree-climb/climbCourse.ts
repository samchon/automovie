import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/index";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { compileClimbCourse } from "./compileClimbCourse";

/** Place the selected public course on the authored climb clock. */
export function climbCourse(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBase.IClimbRoute,
  seconds: number,
): ReturnType<typeof compileClimbCourse> {
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"climb">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "climb", length: seconds, fixed: true, event: false }],
    });
  if (!clock.success) return clock;
  return withContactWarnings(
    compileClimbCourse(context, {
      clocks: [clock.value],
      operands: [
        {
          type: "climb",
          props: { route, start: "start", end: "end" },
        },
      ],
    }),
    clock,
  );
}
