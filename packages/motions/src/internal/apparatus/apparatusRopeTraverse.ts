import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { ROPE_TRAVERSE_CUTS } from "./ROPE_TRAVERSE_CUTS";
import { prepareTraverse } from "./prepareTraverse";

/**
 * Traverse a fixed rope or bar from a single entered grip.
 */
export function apparatusRopeTraverse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IRopeTraverse>,
): ReturnType<typeof prepareTraverse> {
  const { seconds, hold = 0, ...course }: AutoMovieMotionHumanApparatus.IRopeTraverse = context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"traverse" | "settle">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "traverse", length: seconds, fixed: true, event: false },
        { name: "settle", length: hold, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  return withContactWarnings(
    prepareTraverse(context, {
      clocks: [clock.value],
      interrupts: ROPE_TRAVERSE_CUTS,
      operands: [
        {
          type: "climb",
          props: {
            route: { ...course, type: "hands" },
            start: "start",
            end: "settle",
          },
        },
      ],
    }),
    clock,
  );
}
