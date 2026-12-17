import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { ROPE_LANDING_CUTS } from "./ROPE_LANDING_CUTS";
import { prepareRopeSwing } from "./prepareRopeSwing";

/**
 * Swing from both entered rope grips, let go and land.
 */
export function apparatusRopeSwing(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IRopeSwing>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { release, seconds, ...rope }: AutoMovieMotionHumanApparatus.IRopeSwing = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    "start" | "swing" | "release" | "end" | "relax"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "swing", length: release, fixed: true, event: false },
        {
          name: "release",
          length: { type: "at", time: seconds },
          event: false,
        },
      ],
      names: { end: "relax" },
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "swing" | "release" | "end" | "relax"
  > = timing.value;
  return withContactWarnings(
    prepareRopeSwing(context, {
      clocks: [phases],
      interrupts: ROPE_LANDING_CUTS,
      operands: [
        {
          type: "flightSwing",
          props: {
            ...rope,
            start: "start",
            release: "release",
            end: "end",
          },
        },
      ],
    }),
    timing,
  );
}
