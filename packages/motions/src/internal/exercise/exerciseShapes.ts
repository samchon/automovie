import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

type Shape = IAutoMovieMotionHumanPose.IBodyShape;
type Joint = IAutoMovieMotionHumanPose.IJointShape;
type Angle = IAutoMovieMotionHumanPose.Angle;

/** A share of the joint's own range; a negative share goes the other way. */
export function rangeShare(share: number): IAutoMovieMotionHumanPose.IRangeShare {
  return { type: "jointRange", share };
}

/** Both arms alike: the attitude of the upper arm and the bend of the elbow. */
export function bothArms(upper: Joint, elbow: Angle): Shape["joints"] {
  return {
    leftUpperArm: upper,
    rightUpperArm: upper,
    leftLowerArm: { flexion: elbow },
    rightLowerArm: { flexion: elbow },
  };
}

/** Both knees bent alike. The hips and the ankles follow over the planted feet. */
export function bothKnees(flexion: Angle): Shape["joints"] {
  return { leftLowerLeg: { flexion }, rightLowerLeg: { flexion } };
}

/**
 * Straight arms that hang plumb under a trunk tipped forward by `pitch` degrees, an equal
 * angle at the shoulder.
 */
export function hanging(pitch: number, spread: number = 5): Shape["joints"] {
  return bothArms({ flexion: pitch, abduction: spread }, 0);
}

/**
 * Straight arms raised forward to overhead, turned in as far as a raised shoulder asks,
 * with the elbows free to bend behind the head.
 */
export function overhead(elbow: Angle, spread: number = 0): Shape["joints"] {
  return bothArms({ flexion: 172, abduction: spread, twist: rangeShare(-0.7) }, elbow);
}

/**
 * Both forearms turned: a positive share brings the palms ahead on hanging arms and up on
 * level forearms, a negative one brings them back and down.
 */
export function turned(share: number, elbow: Angle): Shape["joints"] {
  const forearm: Joint = { flexion: elbow, twist: rangeShare(share) };
  return { leftLowerArm: forearm, rightLowerArm: forearm };
}
