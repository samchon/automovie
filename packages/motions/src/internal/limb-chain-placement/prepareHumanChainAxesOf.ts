import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * A bone's clinical axes as the body's forward kinematics merges them: its
 * own, else the humanoid table's.
 */
export function prepareHumanChainAxesOf(
  body: IAutoMovieMotionHumanBody,
): (bone: AutoMovieHumanoidBone) => IAutoMovieJointAxes | undefined {
  return (bone: AutoMovieHumanoidBone): IAutoMovieJointAxes | undefined =>
    body.bones[AutoMovieEngineBoneIndex[bone]]?.axes ??
    body.poseResolution.jointAxes[bone];
}
