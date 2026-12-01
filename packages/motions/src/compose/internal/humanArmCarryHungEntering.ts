import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { HumanArmSwingEntered } from "../../posture/internal/HumanArmSwingEntered";
import { humanArmCarryHungRested } from "./humanArmCarryHungRested";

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
 * Parameter posture: The posture of the action's first second.
 * Returns: The room, by the carry's side.
 */
export function humanArmCarryHungEntering(
  member: IAutoMovieMotionHumanArmCarry.ICarry,
  posture: IAutoMovieMotionHumanPosture,
): HumanArmSwingEntered {
  const out: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmClearance.IBaseline>
  > = {};
  out[member.side] = HumanArmClearance.baseline(
    member.body,
    resolveHumanPosture(member.body, humanArmCarryHungRested(member, posture)).pose,
    member.side,
    member.rest,
  );
  return out;
}
