import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanJuggling } from "../../templates/activity/exercise/AutoMovieMotionHumanJuggling";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { JUGGLE } from "./JUGGLE";
import { JUGGLING_CUTS } from "./JUGGLING_CUTS";

/** Prepare the entry and toss windows on the authored clock. */
export function prepareAuthoredJuggling(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanJuggling.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { prepare, perform, ...pattern }: AutoMovieMotionHumanJuggling.IParams = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    "start" | "prepare" | "juggling" | "end" | "relax"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "prepare", length: prepare, fixed: true, event: false },
        { name: "juggling", length: perform, fixed: true, event: false },
      ],
      names: { end: "relax" },
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "prepare" | "juggling" | "end" | "relax"
  > = timing.value;
  return withContactWarnings(
    JUGGLE(context, {
      clocks: [phases],
      interrupts: JUGGLING_CUTS,
      operands: [
        {
          type: "custodyJuggle",
          props: { ...pattern, start: "juggling" },
        },
      ],
    }),
    timing,
  );
}
