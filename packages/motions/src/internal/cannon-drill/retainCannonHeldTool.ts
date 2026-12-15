import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { readMotionHumanHeld } from "../compose/readMotionHumanHeld";
import { humanHeldHold } from "../held-prop/humanHeldHold";

/**
 * Retain custody of a held cannon implement after a withdrawing `operate`
 * insertion (`sponge`, `ram`, `prime` prick) so subsequent drill beats enter
 * with the same hand still carrying the implement.
 */
export function retainCannonHeldTool(
  context: IAutoMovieMotionHumanActionContext,
  prepared: IAutoMovieMotionHumanPrepared,
  prop: string,
  hand?: AutoMovieHumanSide,
): IAutoMovieMotionHumanPrepared {
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    hand,
  );
  if (prepared.holds.some((h) => h.side === side && h.prop === prop))
    return prepared;
  const held: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(
    context,
    side,
    prop,
  );
  if (!held.success) return prepared;
  const part: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  const grip: IAutoMovieMotionHumanPreparedContact | undefined =
    prepared.contacts.find(
      (c: IAutoMovieMotionHumanPreparedContact): boolean =>
        c.part === part &&
        c.kind === "grip" &&
        c.support.kind === "prop" &&
        c.support.carries !== false &&
        c.support.subject === prop,
    );
  const start: number = grip?.start ?? 0;
  return {
    ...prepared,
    holds: [...prepared.holds, { ...humanHeldHold(context, held.value), start }],
  };
}
