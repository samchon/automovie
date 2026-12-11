import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanFingerActs } from "../../handling/AutoMovieMotionHumanFingerActs";
import { recoveredCuts } from "./recoveredCuts";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";

/**
 * Move a held object within or with its hand on the entered base. The move's
 * length is the caller's positive `duration`, refused on that parameter
 * before any phase is laid.
 */
export function fingerActsRegrasp(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IRegrasp>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { prop, side, move } = context.params;
  const read: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("duration", context.params.duration, {
    kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
  });
  if (!read.success) return read;
  const duration: NonNullable<typeof read.value> = read.value;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "end" | "regrasp" | "regrasped"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "regrasp", length: duration, fixed: true, event: false }],
    names: { end: "regrasped" },
  });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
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
