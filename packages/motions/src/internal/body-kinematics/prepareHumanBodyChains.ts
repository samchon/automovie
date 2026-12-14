import {
  AutoMovieCoreHumanoidRestFrame,
  AutoMovieCoreMotionPlanting,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/**
 * A rig's limb chain constants for every limb it has, on the tables every limb
 * fit of a body passes (`prepareHumanLimbFit`), which the body's fit readers
 * are for.
 */
export function prepareHumanBodyChains(
  skeleton: IAutoMovieSkeleton,
  poseResolution: IAutoMovieMotionHumanBody["poseResolution"],
): IAutoMovieMotionHumanBody["chains"] {
  function constants(
    upper: AutoMovieHumanoidBone,
    lower: AutoMovieHumanoidBone,
    effector: AutoMovieHumanoidBone,
  ): AutoMovieCoreMotionPlanting.IChainConstants | null {
    return AutoMovieCoreMotionPlanting.prepareChainConstants({
      skeleton,
      chain: { upper, lower, effector },
      jointAxes: poseResolution.jointAxes,
      restFrames: AutoMovieCoreHumanoidRestFrame,
    });
  }
  const leftArm: AutoMovieCoreMotionPlanting.IChainConstants | null =
    constants("leftUpperArm", "leftLowerArm", "leftHand");
  const leftLeg: AutoMovieCoreMotionPlanting.IChainConstants | null =
    constants("leftUpperLeg", "leftLowerLeg", "leftFoot");
  const rightArm: AutoMovieCoreMotionPlanting.IChainConstants | null =
    constants("rightUpperArm", "rightLowerArm", "rightHand");
  const rightLeg: AutoMovieCoreMotionPlanting.IChainConstants | null =
    constants("rightUpperLeg", "rightLowerLeg", "rightFoot");
  return {
    ...(leftArm === null ? {} : { leftArm }),
    ...(leftLeg === null ? {} : { leftLeg }),
    ...(rightArm === null ? {} : { rightArm }),
    ...(rightLeg === null ? {} : { rightLeg }),
  };
}
