import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";

export function admitHandCustody(
  context: Pick<IGoalContext, "custody" | "rigs">,
  row: Pick<Reader.IAction, "performer" | "interval">,
  { prop, side }: Extract<IHumanAction.Part, { type: "handSequence" | "handDriveHeld" }>["props"],
): IAutoMovieResult<Reader.ICustody | null, IAutoMovieCompilerFinding, null> {
  if (prop === undefined) return { success: true, value: null };
  const socket: string = side === "left" ? "gripLeft" : "gripRight";
  const { start, end } = row.interval;
  const grip = context.rigs.get(row.performer)?.sites.get(socket);
  const hold = context.custody?.find((item) => item.prop === prop && item.carrier === row.performer &&
    item.site === socket && item.interval.start <= start && item.interval.end >= end);
  if (!hold || grip?.bone !== `${side}Hand` || hold.bone !== grip.bone)
    return motionFailure("motion.hand", "reference", prop, "the prop held by this hand throughout the action",
      "The measured grip and the attachment do not cover the same hand and interval.", ["prop"]);
  if (hold.moving) return motionFailure("motion.hand", "service", prop, "a fixed hand attachment",
    "Changing the grip requires a simultaneous contact solve.", ["prop"]);
  return { success: true, value: hold };
}
