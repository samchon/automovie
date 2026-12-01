import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/*
 * A bone's clinical axes as the body's forward kinematics merges them: its
 * own, else the humanoid table's.
 */
export function humanChainAxesOf(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): IAutoMovieJointAxes | undefined {
  return body.bones.get(bone)?.axes ?? body.poseResolution.jointAxes[bone];
}
