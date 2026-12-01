import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { HumanArmSwing } from "../../posture/internal/HumanArmSwing";
import type { HumanArmSwingEntered } from "../../posture/internal/HumanArmSwingEntered";
import { humanArmCarryHungEntering } from "./humanArmCarryHungEntering";
import { humanArmCarryHungRested } from "./humanArmCarryHungRested";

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
  before: (seconds: number) => IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanArmCarry.ICarry {
  const handed: HumanArmSwingEntered = humanArmCarryHungEntering(
    member,
    before(member.from),
  );
  const rest: IAutoMovieMotionHumanArmAngles.IAngles = hanging(
    member,
    before(span.start),
    handed,
  );
  const back: IAutoMovieMotionHumanArmAngles.IAngles | undefined =
    member.back !== undefined || span.relax >= span.end
      ? member.back
      : hanging(member, before(span.end), handed);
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
 * Parameter posture: The posture the arm hangs in.
 * Parameter handed: The arm's room as it entered the action (`entering`).
 * Returns: The rest angles, the same record where nothing is let out.
 */
function hanging(
  member: IAutoMovieMotionHumanArmCarry.ICarry,
  posture: IAutoMovieMotionHumanPosture,
  handed: HumanArmSwingEntered,
): IAutoMovieMotionHumanArmAngles.IAngles {
  const side: AutoMovieHumanSide = member.side;
  const upper: readonly [number, number, number] | undefined = HumanArmSwing(
    member.body,
    humanArmCarryHungRested(member, posture),
    [side],
    undefined,
    undefined,
    undefined,
    handed,
  ).joints[`${side}UpperArm`];
  return upper === undefined || upper[1] === member.rest.upper[1]
    ? member.rest
    : { ...member.rest, upper };
}
