import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IHold } from "./IHold";

/** Test the incoming hand state before this occurrence changes a grip. */
export function admitHands(
  { row, parts }: IHumanAction,
  history: readonly IHold[],
  supports: readonly Reader.IContact[],
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { entry, performer } = row;
  for (const part of parts) {
    if (part.type !== "entered" && part.type !== "enteredStanding" && part.type !== "standingEntry") continue;
    const require = part.props.require;
    if (!require?.free?.length && !require?.held?.length) continue;
    const occupied = new Map<Side, string>();
    for (const item of history) {
      if (item.performer !== performer) continue;
      for (const grip of item.grips)
        if (grip.start <= entry && entry < grip.end) occupied.set(grip.side, item.prop);
    }
    for (const [index, { prop, side }] of (require.held ?? []).entries()) {
      if (side ? occupied.get(side) === prop : occupied.get("left") === prop || occupied.get("right") === prop)
        continue;
      return motionFailure("motion.entry", "participant", prop, "a matching grip on entry",
        "The performer does not hold the required prop in the specified hand.", ["require", "held", index]);
    }
    for (const [index, side] of (require.free ?? []).entries()) {
      const partName = side === "left" ? "leftHand" : "rightHand";
      const bearing = supports.some((contact) => contact.performer === performer &&
        contact.part === partName && contact.kind !== "strike" && contact.action !== row.action &&
        contact.start < entry && entry <= contact.end);
      if (occupied.has(side) || bearing) return motionFailure("motion.entry", "conflict", side,
        "a hand with no load or grip", "The required hand is already occupied.", ["require", "free", index]);
    }
  }
  return { success: true, value: null };
}
