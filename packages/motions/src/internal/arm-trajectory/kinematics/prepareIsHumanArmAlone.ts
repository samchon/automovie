import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Whether an arm is the last limb a posture's solve fits and fits alone: the
 * other arm has no goal and no leg's goal rides a bone of this arm.
 *
 * The posture's solve fits the legs first and the arms after them, so under
 * this condition nothing is fitted after this arm and nothing fitted before it
 * reads it. The rest of the body is then the same whatever this arm's goal, and
 * fitting the arm alone on the posture's pose without it gives the arm the
 * posture's own solve gives. A search over one posture poses that base once and
 * fits each candidate's arm on it.
 * Parameter side: The arm.
 * Returns: The reader of whether the arm fits last and alone, from the posture's
 * limb goals; this arm's own goal is not read.
 */
export function prepareIsHumanArmAlone(
  side: AutoMovieHumanSide,
): (limbs: IAutoMovieMotionHumanPosture["limbs"]) => boolean {
  const other: IsHumanArmAloneOther = side === "left" ? "rightArm" : "leftArm";
  const own: RegExp =
    side === "left"
      ? /^left.*(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/
      : /^right.*(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/;
  function rides(on: AutoMovieHumanoidBone | undefined): boolean {
    return on !== undefined && own.test(on);
  }
  return (limbs: IAutoMovieMotionHumanPosture["limbs"]): boolean =>
    limbs[other] === undefined &&
    !rides(limbs.leftLeg?.on) &&
    !rides(limbs.rightLeg?.on);
}

/**
 * The alternatives of `IsHumanArmAloneOther`'s site.
 */
type IsHumanArmAloneOther = "leftArm" | "rightArm";
