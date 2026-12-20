import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { AutoMovieGeometryJointRomOperations as SharedJointRom } from "../../operations/AutoMovieGeometryJointRomOperations";
const readJointRomConstraint = SharedJointRom.readJointRomConstraint;
import type { IHingedEnd } from "./IHingedEnd";

/**
 * Prepare the end joint as `prepareFitHingedRotationError` reads it, from the
 * rig.
 */
export function prepareHingedEnd(
  source: Pick<IAutoMovieFitChainToTargetProps, "chain" | "restFrames">,
  rig: Pick<AutoMovieGeometryMotionKinematics.IHingedChainFitRig, "basis" | "bone" | "effectorRestInverse">,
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
