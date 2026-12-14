import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
} from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import { readJointRomConstraint } from "../joint-rom/readJointRomConstraint";
import type { IHingedEnd } from "./IHingedEnd";

/**
 * Prepare the end joint as `prepareFitHingedRotationError` reads it, from the
 * rig.
 */
export function prepareHingedEnd(
  source: Pick<IAutoMovieFitChainToTargetProps, "chain" | "restFrames">,
  rig: Pick<AutoMovieEngineMotionKinematics.IHingedChainFitRig, "basis" | "bone" | "effectorRestInverse">,
): IHingedEnd {
  const effector: AutoMovieHumanoidBone = source.chain.effector;
  return {
    basis: rig.basis(effector, "decomposeJointRotation axes"),
    frame: source.restFrames?.[effector],
    constraint: readJointRomConstraint(
      effector,
      rig.bone(effector)?.constraint ?? null,
    ),
    restInverse: rig.effectorRestInverse(),
  };
}
