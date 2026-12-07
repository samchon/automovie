import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { type IWalkPoleFrameHand } from "../pole-vault/IWalkPoleFrameHand";
import type { IWalkPoleCarriageHold } from "./IWalkPoleCarriageHold";

/**
 * The grip windows by which the walk takes each carried prop over for the
 * whole action, the carrying hand's first so it carries and the other
 * steadies (`HumanPerformanceHold`): a hand the action drives is not carried
 * with the trunk by the performance (`HumanSegment.drives`), and a driven
 * held hand must take its prop over
 * (`IAutoMovieMotionHumanActionPlan.hands`).
 * Parameter holds: The carried props.
 * Returns: One grip window per holding hand, over the whole action.
 */
export function walkPoleCarriageGrips(
  holds: readonly IWalkPoleCarriageHold[],
): IAutoMovieMotionHumanContactWindow[] {
  return holds.flatMap(
    (hold: IWalkPoleCarriageHold): IAutoMovieMotionHumanContactWindow[] =>
      hold.pole.hands.map(
        (hand: IWalkPoleFrameHand): IAutoMovieMotionHumanContactWindow => ({
          part: hand.side === "left" ? "leftHand" : "rightHand",
          kind: "grip",
          start: 0,
          end: 1,
          support: { kind: "prop", subject: hold.pole.prop },
        }),
      ),
  );
}
