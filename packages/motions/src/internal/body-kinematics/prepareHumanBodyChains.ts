import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineMotionPlanting,
} from "@automovie/engine";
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
  ): AutoMovieEngineMotionPlanting.IChainConstants | null {
    return AutoMovieEngineMotionPlanting.prepareChainConstants({
      skeleton,
      chain: { upper, lower, effector },
      jointAxes: poseResolution.jointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    });
  }
  const leftArm: AutoMovieEngineMotionPlanting.IChainConstants | null =
    constants("leftUpperArm", "leftLowerArm", "leftHand");
  const leftLeg: AutoMovieEngineMotionPlanting.IChainConstants | null =
    constants("leftUpperLeg", "leftLowerLeg", "leftFoot");
  const rightArm: AutoMovieEngineMotionPlanting.IChainConstants | null =
    constants("rightUpperArm", "rightLowerArm", "rightHand");
  const rightLeg: AutoMovieEngineMotionPlanting.IChainConstants | null =
    constants("rightUpperLeg", "rightLowerLeg", "rightFoot");
  return {
    ...(leftArm === null ? {} : { leftArm }),
    ...(leftLeg === null ? {} : { leftLeg }),
    ...(rightArm === null ? {} : { rightArm }),
    ...(rightLeg === null ? {} : { rightLeg }),
  };
}
