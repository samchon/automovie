import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

/** Both knees bent alike. The hips and the ankles follow over the planted feet. */
export function bothKnees(flexion: Angle): Shape["joints"] {
  return { leftLowerLeg: { flexion }, rightLowerLeg: { flexion } };
}
type Shape = IAutoMovieMotionHumanPose.IBodyShape;

type Angle = IAutoMovieMotionHumanPose.Angle;
