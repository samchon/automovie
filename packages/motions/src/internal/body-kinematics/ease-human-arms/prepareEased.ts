import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { prepareBlendHumanJointBetween } from "../../joint-interpolation/prepareBlendHumanJointBetween";

import { LINKED } from "./LINKED";
import { ARM_SIDE } from "./ARM_SIDE";

/**
 * A posture with its arms' and digits' joints eased from one set to
 * another by a weight, the arm links on their own joints' arcs
 * (`blendHumanJoint`) and the digits angle by angle, as a trajectory plays
 * them.
 * Parameter body: The body.
 * Parameter eases: Whether a joint is eased.
 * Parameter from: A joint's angles at weight 0; the posture's own where
 * none is given.
 * Parameter to: A joint's angles at weight 1; the posture's own where none
 * is given.
 * Returns: For the posture whose joints are eased and the weight, 0 for
 * `from` and 1 for `to`, the posture with those joints eased.
 */
export function prepareEased(
  body: IAutoMovieMotionHumanBody,
  eases: (bone: AutoMovieHumanoidBone) => boolean,
  from: (
    bone: AutoMovieHumanoidBone,
  ) => readonly [number, number, number] | undefined,
  to: (
    bone: AutoMovieHumanoidBone,
  ) => readonly [number, number, number] | undefined,
): (
  posture: IAutoMovieMotionHumanPosture,
  weight: number,
) => IAutoMovieMotionHumanPosture {
  // Each linked bone's blend, by its place in the pose.
  const blends: ReturnType<typeof prepareBlendHumanJointBetween>[] = [];
  for (const bone of Object.keys(LINKED) as AutoMovieHumanoidBone[])
    blends[AutoMovieEngineBoneIndex[bone]] = prepareBlendHumanJointBetween(
      body,
      bone,
    );
  return (
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
  ): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const bone of Object.keys(
      posture.joints,
    ) as AutoMovieHumanoidBone[]) {
      const own: readonly [number, number, number] | undefined =
        posture.joints[bone];
      if (own === undefined || ARM_SIDE[bone] === undefined || !eases(bone))
        continue;
      const a: readonly [number, number, number] = from(bone) ?? own;
      const b: readonly [number, number, number] = to(bone) ?? own;
      joints[bone] = LINKED[bone] !== undefined
        ? blends[AutoMovieEngineBoneIndex[bone]]!(a, b)(weight)
        : [
            a[0] + (b[0] - a[0]) * weight,
            a[1] + (b[1] - a[1]) * weight,
            a[2] + (b[2] - a[2]) * weight,
          ];
    }
    return { ...posture, joints };
  };
}
