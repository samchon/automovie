import type {
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanChannelClaims } from "../../action-channels/humanChannelClaims";

/**
 * Refuses a claimed channel that the carrier keeps for itself.
 */
export function requireYielded(
  carrier: IAutoMovieMotionHumanSegment,
  name: AutoMovieMotionHumanActionKey,
  channels: readonly AutoMovieMotionHumanChannelClaim[],
): void {
  const yielded: readonly AutoMovieMotionHumanChannelClaim[] =
    carrier.motion.yields ?? [];

  // A yielded hand covers its digits. Yielding one digit does not give
  // up the rest of the hand.
  const kept: AutoMovieMotionHumanChannelClaim[] = channels.filter(
    (c: AutoMovieMotionHumanChannelClaim): boolean =>
      !humanChannelClaims(yielded, c),
  );
  if (kept.length !== 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "channel",
      axis: "over",
      value: kept,
      feasible: { kind: "alternatives", values: [...yielded] },
      reason: `${name} claims ${channels.join(", ")}, and ${carrier.name} (${carrier.id}) keeps ${kept.join(", ")} for itself (it yields ${yielded.join(", ") || "nothing"})`,
      fix: `end ${name} before ${carrier.name} begins, use a yielded channel, or perform ${name} as an action of its own`,
    });
}
