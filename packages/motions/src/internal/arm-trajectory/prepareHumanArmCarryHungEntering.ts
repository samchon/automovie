import type {
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmClearanceBaseline } from "../../internal/arm-clearance/HumanArmClearance";
import type { HumanArmSwingEntered } from "../../internal/arm-trajectory/swing/HumanArmSwingEntered";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { prepareHumanArmCarryHungRested } from "./prepareHumanArmCarryHungRested";

/*
 * A carry's arm's room as it enters its action.
 */
/*
 * A carry's arm's room as it enters its action: its rest in the posture of the
 * action's first second, read as the hanging-arm owner reads a room
 * (`HumanArmClearance.baseline`). An arm the action before left lying on a
 * thigh enters deeper than it hangs in the quiet stance; the carry starts on
 * that arm, so its let-out reads that depth as the arm's own.
 * Parameter member: The carry.
 * Returns: The reader of the room, by the carry's side, at the posture of the
 * action's first instant.
 */
export function prepareHumanArmCarryHungEntering(
  member: IAutoMovieMotionHumanArmCarry.ICarry,
): (posture: IAutoMovieMotionHumanPosture) => HumanArmSwingEntered {
  const { body, side, rest }: IAutoMovieMotionHumanArmCarry.ICarry = member;
  const rested: ReturnType<typeof prepareHumanArmCarryHungRested> =
    prepareHumanArmCarryHungRested(member);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const baseline: ReturnType<typeof prepareHumanArmClearanceBaseline> =
    prepareHumanArmClearanceBaseline(body, side);
  return (posture: IAutoMovieMotionHumanPosture): HumanArmSwingEntered => {
    const room: IAutoMovieMotionHumanArmClearance.IBaseline = baseline(
      resolve(rested(posture)).pose,
      rest,
    );
    return side === "left" ? { left: room } : { right: room };
  };
}
