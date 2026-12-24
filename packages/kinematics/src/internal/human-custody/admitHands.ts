import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  AutoMovieHumanSide as Side,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { bearsLoad } from "../human-action/bearsLoad";
import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IHold } from "./IHold";

/** Test the incoming hand state before this occurrence changes a grip. */
export function admitHands(
  { row, parts }: IHumanAction,
  history: readonly IHold[],
  supports: readonly Reader.IContact[],
  terminal: number,
  props: ReadonlyMap<string, IRetainedProps["declarations"][number]>,
  verifyTakenAfterFit = false,
  performers: readonly string[] = [],
  temporary: readonly Reader.IContact[] = [],
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { entry, performer } = row;
  for (const part of parts) {
    if (
      part.type !== "entered" &&
      part.type !== "enteredStanding" &&
      part.type !== "standingEntry"
    )
      continue;
    const require = part.props.require;
    if (!require) continue;
    for (const [index, { partner }] of (require.partner ?? []).entries())
      if (!partner || partner === performer || !performers.includes(partner))
        return motionFailure("motion.entry", "participant", partner ?? null, "a distinct staged partner",
          "The required partner is absent or names the acting performer.", ["require", "partner", index, "partner"]);
    const windows = temporary.length && (require.bearing?.length || require.free?.length)
      ? [...supports, ...temporary]
      : supports;
    for (
      const [index, { part: body, kind }] of
      (require.bearing ?? []).entries()
    )
      if (!windows.some((c) => c.performer === performer &&
          c.start < entry && entry <= c.end && c.part === body && c.kind === kind && bearsLoad(c)))
        return motionFailure("motion.entry", "base", body, "an incoming " + kind + " support",
          "No preceding support bears on this body part.", ["require", "bearing", index]);
    if (require.hoist) {
      const { textile, staff } = require.hoist;
      const panel = props.get(textile);
      // Material preparation verifies the common model and binds the whole
      // edge. A held staff by itself establishes no textile attachment.
      if (textile === staff || !props.get(staff)?.subject || !panel?.subject ||
          panel.soft?.type !== "textile" || panel.soft.staff !== staff)
        return motionFailure("motion.entry", "reference", textile,
          "a textile attached to the distinct staff " + staff,
          "The entered props do not declare this hoist attachment.", ["require", "hoist"]);
    }
    if (!require.free?.length && !require.held?.length) continue;
    const occupied = new Map<Side, string>();
    for (const item of history) {
      if (item.performer !== performer) continue;
      for (const grip of item.grips)
        if (
          grip.start <= entry &&
          (entry < grip.end ||
          (terminal === 0 &&
          entry === 0 &&
          grip.end === 0))
        )
          occupied.set(grip.side, item.prop);
    }
    for (
      const [index, { prop, side, takenBy }] of
      (require.held ?? []).entries()
    ) {
      if (takenBy && !verifyTakenAfterFit) return motionFailure("motion.entry", "service", prop,
        "an achieved parry against the entered held attack", "The blade meeting has no verified contact.",
        ["require", "held", index, "takenBy"]);
      if (
        side ? occupied.get(side) === prop : occupied.get("left") === prop || occupied.get("right") === prop
      )
        continue;
      return motionFailure(
        "motion.entry",
        "participant",
        prop,
        "a matching grip on entry",
        "The performer does not hold the required prop in the specified hand.",
        ["require", "held", index],
      );
    }
    for (const [index, side] of (require.free ?? []).entries()) {
      const partName = side === "left" ? "leftHand" : "rightHand";
      const bearing = windows.some((contact) => contact.performer === performer &&
        contact.part === partName && (contact.kind === "grip" || bearsLoad(contact)) &&
        contact.start < entry && entry <= contact.end);
      if (occupied.has(side) || bearing) return motionFailure("motion.entry", "conflict", side,
        "a hand with no load or grip", "The required hand is already occupied.", ["require", "free", index]);
    }
  }
  return { success: true, value: null };
}
