import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanRange } from "@automovie/interface";

import { humanRangeLimit } from "./humanRangeLimit";
import { humanRangeAdmitAmount } from "./humanRangeAdmitAmount";
import { humanRangeShareOf } from "./humanRangeShareOf";
import { humanRangeChecked } from "./humanRangeChecked";

/*
 * The clinical degrees of a joint's motion by an amount.
 * Parameter bone: The joint.
 * Parameter motion: The motion.
 * Parameter input: The amount, on any rung.
 * Returns: Signed degrees, as the posture's clinical angles are.
 * When the joint has no range, the motion's axis is locked or
 * has no room, explicit degrees are negative or past the limit, or an
 * explicit source is empty.
 */
export function humanRangeDegrees(
  bone: AutoMovieHumanoidBone,
  motion: IAutoMovieMotionHumanRange.Motion,
  input: IAutoMovieMotionHumanRange.Amount,
): number {
  const end: number | null = humanRangeLimit(bone, motion);
  if (end === null) throw new Error(`${bone} has no range in ${motion}`);
  const amount: IAutoMovieMotionHumanRange.IAmountSource = humanRangeAdmitAmount(input);
  if (amount.type !== "explicit") return humanRangeShareOf(amount) * end;
  humanRangeChecked(amount, Math.abs(end), `${bone} ${motion}`);
  return Math.sign(end) * amount.degrees;
}
