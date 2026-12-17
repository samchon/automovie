import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import type { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { BALANCE_RECOVERY } from "./balance-recovery/BALANCE_RECOVERY";

/** Keep the footing until the impulse acts, then catch it on the feet. */
export function balanceRecovery(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanReaction.IBalanceRecovery>,
): ReturnType<typeof BALANCE_RECOVERY> {
  const {
    impulse,
    wait,
    recover,
  }: AutoMovieMotionHumanReaction.IBalanceRecovery = context.params;
  return BALANCE_RECOVERY(context, {
    timing: {
      phases: [
        { name: "wait", length: wait, fixed: true, event: false },
        { name: "disturbed", length: recover, fixed: true },
      ],
    },
    operands: [
      AutoMovieMotionHumanStep.capture<"disturbed" | "end">({
        impulse,
        time: "disturbed",
        end: "end",
      }),
    ],
  });
}
