import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import { rangeShare } from "./rangeShare";

/**
 * Both forearms turned: a positive share brings the palms ahead on hanging arms and up on
 * level forearms, a negative one brings them back and down.
 */
export function turned(share: number, elbow: Angle): Shape["joints"] {
  const forearm: Joint = { flexion: elbow, twist: rangeShare(share) };
  return { leftLowerArm: forearm, rightLowerArm: forearm };
}
type Shape = IAutoMovieMotionHumanPose.IBodyShape;
type Joint = IAutoMovieMotionHumanPose.IJointShape;

type Angle = IAutoMovieMotionHumanPose.Angle;
