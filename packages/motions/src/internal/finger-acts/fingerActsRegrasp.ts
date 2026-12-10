import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanFingerActs } from "../../handling/AutoMovieMotionHumanFingerActs";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { recoveredCuts } from "./recoveredCuts";

/**
 * Move a held object within or with its hand on the entered base. The move's
 * length is the caller's positive `duration`, refused on that parameter
 * before any phase is laid.
 */
export function fingerActsRegrasp(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IRegrasp>,
): IAutoMovieMotionHumanPrepared {
  const { prop, side, move } = context.params;
  const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    context.params.duration,
    0,
    "s",
  );
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "end" | "regrasp" | "regrasped"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "regrasp", length: duration, fixed: true, event: false }],
    names: { end: "regrasped" },
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.regrip(context, {
        phases,
        prop,
        side,
        move,
        start: "start",
        end: "end",
      }),
    ],
    family: "regrasp",
    decisive: "regrasped",
    interrupts: recoveredCuts("regrasped"),
  });
}
