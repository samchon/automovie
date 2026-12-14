import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineMotionKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { mirrorHumanLimb } from "../bone-symmetry/mirrorHumanLimb";
import type { IHumanLimbRead } from "./IHumanLimbRead";
import { humanLimbChain } from "./humanLimbChain";

/**
 * Prepare the placer of a limb's prescribed swivels once for every read of it.
 *
 * The engine's limb (`prepareSeededChainFitLimb`) fixes the rig's clinical
 * axes, the chain's constants and the hinged placer's rig once; each read then
 * places only its records (`IHumanLimbRead.image`) under its goal's bend and
 * end rotation, the same to the bit as
 * `AutoMovieEngineMotionKinematics.prepareHingedChainAt` of its request, as
 * Tolani, Goswami and Badler (2000, sections 3.2.3-3.2.4) fix a limb's
 * geometry once and place each target at a swivel in closed form. A left limb
 * is read as the right limb of its mirror image.
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Returns: The placer and its effector readers for that same source pose.
 */
export function prepareHumanLimbPlacer(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (read: IHumanLimbRead) => AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace {
  const fit: ReturnType<
    typeof AutoMovieEngineMotionKinematics.prepareSeededChainFitLimb
  > = AutoMovieEngineMotionKinematics.prepareSeededChainFitLimb(
    {
      skeleton: body.skeleton,
      chain: humanLimbChain(
        limb === "leftArm" || limb === "leftLeg" ? mirrorHumanLimb(limb) : limb,
      ),
      topology: body.topology,
      jointAxes: AutoMovieEngineHumanoidJointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    },
    body.poseResolution,
  );
  return ({
    image,
    request,
  }: IHumanLimbRead): AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace =>
    fit(image, {
      bend: request.bend,
      ...(request.effectorRotation === undefined
        ? {}
        : { effectorRotation: request.effectorRotation }),
    });
}
