import {
  IAutoMovieVector3,
  type IAutoMoviePreparedChainPlant,
  type IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionPlanting } from "../../motion/retarget/AutoMovieCoreMotionPlanting";

/**
 * Prepare a chain from the rig's constants (`prepareChainConstants`), which
 * reads its articulation-free frames under a pose from the world frame of the
 * chain root's parent in that pose: what `prepareChainPlant` reads by forward kinematics of the whole
 * pose with the chain's two joints left out, composed here from the one frame
 * that depends on the pose. The placed chain carries the constants' rig-only
 * fit readers (`IPreparedChainPlant.rig`).
 * @param constants The chain's rig constants.
 * @returns From the world frame of the chain root's parent in the pose (the
 * pose's root transform for a chain hung from the root), model metres, the
 * prepared chain, as `prepareChainPlant` reads it.
 */
export function plantingPreparePlaceChainPlant(
  constants: AutoMovieCoreMotionPlanting.IChainConstants,
): (
  parent: AutoMovieCoreMotionPlanting.IPlaceChainPlantParent,
) => IAutoMoviePreparedChainPlant {
  return (
    parent: AutoMovieCoreMotionPlanting.IPlaceChainPlantParent,
  ): IAutoMoviePreparedChainPlant => {
    const upperRotation: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.multiply(
      parent.worldRotation,
      constants.upperRotation,
    );
    const upperPosition: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      parent.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(
        parent.worldRotation,
        constants.upperTranslation,
      ),
    );
    const lowerRotation: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.multiply(upperRotation, constants.lowerRotation);
    const lowerPosition: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      upperPosition,
      AutoMovieCoreQuaternion.rotateVector(
        upperRotation,
        constants.lowerOffset,
      ),
    );
    return {
      chain: constants.chain,
      upper: {
        bone: constants.chain.upper,
        localRotation: constants.upperRotation,
        worldPosition: upperPosition,
        worldRotation: upperRotation,
      },
      lower: {
        bone: constants.chain.lower,
        localRotation: constants.lowerRotation,
        worldPosition: lowerPosition,
        worldRotation: lowerRotation,
      },
      upperDomain: constants.upperDomain,
      lowerDomain: constants.lowerDomain,
      end: AutoMovieCoreVector3.add(
        lowerPosition,
        AutoMovieCoreQuaternion.rotateVector(
          lowerRotation,
          constants.effectorOffset,
        ),
      ),
      hinge: AutoMovieCoreQuaternion.rotateVector(
        lowerRotation,
        constants.hinge,
      ),
      lowerOffset: constants.lowerOffset,
      lowerRotation: constants.lowerRotation,
      effectorOffset: constants.effectorOffset,
      effectorBaseRotation: constants.effectorBaseRotation,
      rig: constants.rig,
    };
  };
}
