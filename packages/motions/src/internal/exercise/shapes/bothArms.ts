import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

/** Both arms alike: the attitude of the upper arm and the bend of the elbow. */
export function bothArms(upper: Joint, elbow: Angle): Shape["joints"] {
  return {
    leftUpperArm: upper,
    rightUpperArm: upper,
    leftLowerArm: { flexion: elbow },
    rightLowerArm: { flexion: elbow },
  };
}
type Shape = IAutoMovieMotionHumanPose.IBodyShape;
type Joint = IAutoMovieMotionHumanPose.IJointShape;

type Angle = IAutoMovieMotionHumanPose.Angle;
