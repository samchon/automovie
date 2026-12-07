import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_GRIP_CLOSING } from "../grasp/HUMAN_GRIP_CLOSING";
import { prepareHumanGripBones } from "../pickup/prepareHumanGripBones";

/** The digits this grip may write. An omitted selection keeps the full grip. */
export function gripDigitBones(
  side: AutoMovieHumanSide,
  kind: AutoMovieGripKind,
  digits: readonly IAutoMovieMotionHumanGrip.Digit[] | undefined,
): readonly AutoMovieHumanoidBone[] | undefined {
  if (digits === undefined) return undefined;
  const allowed: readonly IAutoMovieMotionHumanGrip.Digit[] = HUMAN_GRIP_CLOSING[kind];
  if (
    digits.length === 0 ||
    digits.some((digit, i): boolean => !allowed.includes(digit) || digits.indexOf(digit) !== i)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "digits.close",
      value: digits.join(", "),
      feasible: { kind: "alternatives", values: allowed },
      reason: `a ${kind} grip needs at least one distinct participating digit`,
      fix: "name distinct digits of this grip kind",
    });
  return digits.flatMap(prepareHumanGripBones(side));
}
