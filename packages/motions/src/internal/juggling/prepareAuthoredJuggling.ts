import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanJuggling } from "../../templates/activity/exercise/AutoMovieMotionHumanJuggling";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { withContactWarnings } from "../partner-contact/withContactWarnings";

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
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      family: "juggle",
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.juggle(context, {
          ...pattern,
          phases,
          start: "juggling",
        }),
      ],
      decisive: "relax",
      interrupts: CUTS,
    }),
    timing,
  );
}

const CUTS: IAutoMovieMotionHumanPreparedCuts = defineHumanCuts({
  rows: [
    { target: "stand", window: "fromRelax", blend: "smooth" },
    { target: "juggle", window: "fromRelax", blend: "smooth" },
  ],
});
