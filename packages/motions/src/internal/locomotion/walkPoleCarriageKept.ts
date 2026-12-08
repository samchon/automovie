import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";

import { prepareHumanGripFingers } from "../partner-exchange/prepareHumanGripFingers";
import { type IWalkPoleFrameHand } from "../pole-vault/IWalkPoleFrameHand";
import type { IWalkPoleCarriageHold } from "./IWalkPoleCarriageHold";

/**
 * The holds the walk keeps: each carried prop stays in its hands with the
 * fingers they entered with, from the walk's start, so an action cut into the
 * walk at any second (a vault out of its run) enters with the prop held, as a
 * draw from a carrier leaves its prop held (`drawFromCarrier`).
 * Parameter context: The action's context.
 * Parameter holds: The carried props.
 * Returns: One hold per holding hand, from the action's start.
 */
export function walkPoleCarriageKept(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  holds: readonly IWalkPoleCarriageHold[],
): IAutoMovieMotionPropHold[] {
  return holds.flatMap(
    (hold: IWalkPoleCarriageHold): IAutoMovieMotionPropHold[] =>
      hold.pole.hands.map(
        (hand: IWalkPoleFrameHand): IAutoMovieMotionPropHold => ({
          side: hand.side,
          prop: hold.pole.prop,
          start: 0,
          fingers: prepareHumanGripFingers(hand.side)(context.entry.pose),
        }),
      ),
  );
}
