import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanExpressive } from "../../templates/expression/expressive/AutoMovieMotionHumanExpressive";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { admitHumanEntryHeld } from "../action-entry/admitHumanEntryHeld";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareCoinDisplay } from "./prepareCoinDisplay";
import { recoveryCuts } from "./recoveryCuts";

/**
 * Open the apparently loaded hand for the reveal of a coin vanish.
 */
export function expressiveCoinVanishReveal(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.ICoinVanishReveal>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { side, coin, open, opening, display, recover }: AutoMovieMotionHumanExpressive.ICoinVanishReveal =
    context.params;
  const hand: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
    context,
    { side, axis: "side" },
  );
  if (!hand.success) return hand;
  const holder: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(
    context,
    {
      prop: coin,
      axis: "coin",
    },
  );
  if (!holder.success) return holder;
  const duration: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "opening",
    opening,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
      open: "minimum",
    },
  );
  if (!duration.success) return duration;
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<
    "opening" | "emptyHandShown" | "displayEnded"
  >> = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      {
        name: "opening",
        length: duration.value,
        fixed: true,
        event: false,
      },
      { name: "emptyHandShown", length: display, fixed: true },
      { name: "displayEnded", length: recover, fixed: true },
    ],
  });
  if (!timed.success) return withContactWarnings(timed, hand, holder, duration);
  const phases: IAutoMovieMotionHumanPhases<
    "opening" | "emptyHandShown" | "displayEnded" | "start" | "end"
  > = timed.value;
  return withContactWarnings(
    prepareCoinDisplay(context, {
      clocks: [phases],
      operands: [
        {
          type: "custodyCarry",
          props: {
            prop: coin,
            sides: [holder.value],
            start: "start",
            end: "end",
          },
        },
        {
          type: "handSequence",
          props: {
            side,
            keys: [
              { time: "emptyHandShown", digits: open, stop: true },
              { time: "displayEnded", digits: [], stop: true },
            ],
            back: "end",
          },
        },
      ],
      get interrupts(): ReturnType<typeof recoveryCuts> {
        return recoveryCuts("displayEnded");
      },
    }),
    hand,
    holder,
    duration,
    timed,
  );
}
