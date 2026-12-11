import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanFingerActs } from "../../handling/AutoMovieMotionHumanFingerActs";
import { recoveredCuts } from "./recoveredCuts";

/**
 * Pinch and turn one articulated page of a supported book.
 */
export function fingerActsTurnPage(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.ITurnPage>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { book, side, angle, approach, turn, recover } = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "approach" | "pageHeld" | "pageTurned" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: approach, fixed: true, event: false },
      { name: "pageHeld", length: turn, fixed: true },
      { name: "pageTurned", length: recover, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanGrip.prepareDrive(context, {
        phases,
        target: { type: "site", entity: book, site: "page-edge" },
        effector: { type: "hand", side, surface: "grip" },
        mechanism: { type: "swing", angle },
        time: "pageHeld",
        holdEnd: "pageTurned",
        end: "end",
      }),
    ],
    family: "turnPage",
    decisive: "pageTurned",
    interrupts: recoveredCuts("pageTurned"),
  });
}
