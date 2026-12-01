import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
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
  const { body }: ILieDownFeetBonesPrepared = prepared;
  return [
    "leftFoot",
    "rightFoot",
    "leftLowerLeg",
    "rightLowerLeg",
    ...(["heel", "ball", "toe"] as const).flatMap(
      (socket: IAutoMovieMotionHumanFoot.Socket): AutoMovieHumanoidBone[] => [
        body.surfaces.sockets[`${socket}Left`].bone,
        body.surfaces.sockets[`${socket}Right`].bone,
      ],
    ),
  ].filter(
    (
      value: AutoMovieHumanoidBone,
      at: number,
      list: readonly AutoMovieHumanoidBone[],
    ): boolean => list.indexOf(value) === at,
  );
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
