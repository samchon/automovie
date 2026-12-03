import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/*
 * The bones the feet's reads demand: both feet and shanks and each sole
 * socket's bone.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `feetBones`.
 */
export function lieDownFeetBones(
  prepared: ILieDownFeetBonesPrepared,
): readonly AutoMovieHumanoidBone[] {
  const { sockets }: IAutoMovieMotionHumanBody["surfaces"] =
    prepared.body.surfaces;
  return [
    "leftFoot",
    "rightFoot",
    "leftLowerLeg",
    "rightLowerLeg",
    sockets.heelLeft.bone,
    sockets.heelRight.bone,
    sockets.ballLeft.bone,
    sockets.ballRight.bone,
    sockets.toeLeft.bone,
    sockets.toeRight.bone,
  ];
}

/*
 * The `feetBones` of `lieDown.plan`, built from what that plan prepared.
 */

/*
 * What `lieDown.plan` prepared for its `feetBones`.
 */
export interface ILieDownFeetBonesPrepared {
  /*
   * The `body` `lieDown.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;
}
