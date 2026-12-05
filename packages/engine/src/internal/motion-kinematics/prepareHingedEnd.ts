import type { IAutoMovieFitChainToTargetProps, AutoMovieHumanoidBone } from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";

import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import type { IHingedEnd } from "./IHingedEnd";

/**
 * Prepare the end joint as `prepareFitHingedRotationError` reads it, from the
 * rig.
 */
export function prepareHingedEnd(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
): IHingedEnd {
  const effector: AutoMovieHumanoidBone = source.chain.effector;
  return {
    basis: rig.basis(effector, "decomposeJointRotation axes"),
    frame: source.restFrames?.[effector],
    constraint: AutoMovieEngineKinematics.getConstraint(
      effector,
      rig.bone(effector)?.constraint ?? null,
    ),
    restInverse: rig.effectorRestInverse(),
  };
}
