import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type {
  AutoMovieMotionHumanReaction,
} from "../../../reaction/AutoMovieMotionHumanReaction";

/**
 * Regain balance on the feet after a bump or sudden movement underfoot.
 *
 * Enter standing on both feet. The base holds through `disturbed`.
 * The capture command keeps the original footing for an absorbed impulse,
 * or publishes `capture1` and subsequent plants for the recovery steps.
 * The authored wait and recovery remain fixed under manner.
 *
 * @param context The performer, impulse and the two staging intervals.
 * @returns The standing response, decisive when the disturbance arrives.
 * @throws {AutoMovieMotionHumanRefusal} On an unsupported entry, invalid
 *   timing, or an impulse beyond the feet's admitted capture range.
 * @see AutoMovieMotionHumanStep.capture
 * @mechanics delegated
 */
export function balanceRecovery(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanReaction.IBalanceRecovery>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const { impulse, wait, recover }: AutoMovieMotionHumanReaction.IBalanceRecovery = context.params;
  const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
    "recover",
    recover,
    0,
    "s",
  );
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "wait" | "disturbed" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: wait, fixed: true, event: false },
      { name: "disturbed", length: duration, fixed: true },
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      AutoMovieMotionHumanStep.capture(context, {
        phases,
        impulse,
        time: "disturbed",
      }),
    ],
    decisive: "disturbed",
  });
}
