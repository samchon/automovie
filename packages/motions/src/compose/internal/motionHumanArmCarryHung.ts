import type {
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { HumanArmSwingEntered } from "../../internal/arm-trajectory/swing/HumanArmSwingEntered";
import { prepareHumanArmSwing } from "../../posture/internal/prepareHumanArmSwing";
import { prepareHumanArmCarryHungEntering } from "./prepareHumanArmCarryHungEntering";
import { prepareHumanArmCarryHungRested } from "./prepareHumanArmCarryHungRested";

/*
 * A planned carry whose rest ends are the arm hanging where its span leaves and
 * regains it: its rest let out by `HumanArmSwing.of` on the posture so far at
 * the span's start, and, where the span returns and names no arm of its own to
 * return to, at the span's end. Off the plan the carry writes that same hanging
 * arm, so the plan starts and ends on the arm shown.
 * Parameter member: The carry.
 * Parameter span: Its span.
 * Parameter before: The posture so far, the planned arms left out.
 * Returns: The carry, itself where neither end is let out.
 */
export function motionHumanArmCarryHung(
  member: IAutoMovieMotionHumanArmCarry.ICarry,
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
  before: (t: number) => IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanArmCarry.ICarry {
  const hanging: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanArmAngles.IAngles = prepareHanging(
    member,
    prepareHumanArmCarryHungEntering(member)(before(member.start)),
  );
  const rest: IAutoMovieMotionHumanArmAngles.IAngles = hanging(
    before(span.start),
  );
  const back: IAutoMovieMotionHumanArmAngles.IAngles | undefined =
    member.back !== undefined || span.relax >= span.end
      ? member.back
      : hanging(before(span.end));
  if (rest === member.rest && (back === undefined || back === member.rest))
    return member;
  return {
    ...member,
    rest,
    ...(back === undefined ? {} : { back }),
  };
}

/*
 * A carry's rest arm hanging in a posture: its upper arm let out by the least
 * abduction that keeps it clear (`HumanArmSwing.of`).
 * Parameter member: The carry.
 * Parameter handed: The arm's room as it entered the action (`entering`).
 * Returns: The rest angles in the posture the arm hangs in, the same record
 * where nothing is let out.
 */
function prepareHanging(
  member: IAutoMovieMotionHumanArmCarry.ICarry,
  handed: HumanArmSwingEntered,
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanArmAngles.IAngles {
  const { rest }: IAutoMovieMotionHumanArmCarry.ICarry = member;
  const left: boolean = member.side === "left";
  const rested: ReturnType<typeof prepareHumanArmCarryHungRested> =
    prepareHumanArmCarryHungRested(member);
  const swing: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(
    member.body,
    [member.side],
    handed,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanArmAngles.IAngles => {
    const { joints }: IAutoMovieMotionHumanPosture = swing(rested(posture));
    const upper: readonly [number, number, number] | undefined = left
      ? joints.leftUpperArm
      : joints.rightUpperArm;
    return upper === undefined || upper[1] === rest.upper[1]
      ? rest
      : { ...rest, upper };
  };
}
