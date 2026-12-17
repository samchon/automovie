import type {
  AutoMovieHumanLimb,
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { humanChannelClaims } from "../../action-channels/humanChannelClaims";
import { findHumanContactLimb } from "../../action-preparation/findHumanContactLimb";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";

/**
 * Refuses a claimed channel that the carrier keeps or needs for a bearing
 * arm in the shared span.
 */
export function requireYielded(
  carrier: Pick<IAutoMovieMotionHumanSegment, "motion" | "name" | "id" | "offset">,
  name: AutoMovieMotionHumanActionKey,
  channels: readonly AutoMovieMotionHumanChannelClaim[],
  span: IAutoMovieMotionInterval,
): readonly IAutoMovieMotionError[] {
  if (span.end <= span.start) return [];
  const offered: readonly AutoMovieMotionHumanChannelClaim[] = carrier.motion.yields ??
    [];
  let first: number = channels.some(
    (channel) => !humanChannelClaims(offered, channel),
  )
    ? span.start
    : Infinity;
  const support: AutoMovieMotionHumanChannelClaim[] = [];
  for (const contact of carrier.motion.contacts) {
    if (
      contact.load === 0 ||
      contact.kind === "grip" ||
      contact.kind === "strike"
    )
      continue;
    const limb: AutoMovieHumanLimb | undefined =
      findHumanContactLimb(contact.part);
    if (limb !== "leftArm" && limb !== "rightArm") continue;
    const start: number = Math.max(
      span.start,
      carrier.offset + contact.start * carrier.motion.end,
    );
    // A terminal contact persists while its carrier holds the final pose.
    const end: number = contact.end === 1
      ? span.end
      : Math.min(span.end, carrier.offset + contact.end * carrier.motion.end);
    if (start >= end) continue;
    const claims: AutoMovieMotionHumanChannelClaim[] =
      [limb, limb === "leftArm" ? "leftHand" : "rightHand"];
    support.push(...claims);
    if (
      start < first &&
      channels.some((channel) => humanChannelClaims(claims, channel))
    )
      first = start;
  }
  if (first === Infinity) return [];
  const yielded: readonly AutoMovieMotionHumanChannelClaim[] =
    offered.filter(
      (channel: AutoMovieMotionHumanChannelClaim): boolean =>
        !humanChannelClaims(support, channel),
    );

  // A yielded hand covers its digits. Yielding one digit does not give
  // up the rest of the hand.
  const kept: AutoMovieMotionHumanChannelClaim[] = channels.filter(
    (c: AutoMovieMotionHumanChannelClaim): boolean =>
      !humanChannelClaims(yielded, c),
  );
  return [toHumanMotionError({
      kind: "channel",
      axis: "over",
      value: kept,
      feasible: { kind: "alternatives", values: [...yielded] },
      reason: `${name} claims ${channels.join(", ")}, and ${carrier.name} (${carrier.id}) keeps ${kept.join(", ")} for itself (it yields ${yielded.join(", ") || "nothing"})`,
      fix: `end ${name} before ${carrier.name} begins, use a yielded channel, or perform ${name} as an action of its own`,
    }, first)];
}
