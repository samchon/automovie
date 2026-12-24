import type {
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryChainPlant } from "../../motion/chain/AutoMovieGeometryChainPlant";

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
  constants: AutoMovieGeometryChainPlant.IChainConstants,
): (
  parent: AutoMovieGeometryChainPlant.IPlaceChainPlantParent,
) => IAutoMoviePreparedChainPlant {
  return (
    parent: AutoMovieGeometryChainPlant.IPlaceChainPlantParent,
  ): IAutoMoviePreparedChainPlant => {
    const upperRotation: IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.multiply(
      parent.worldRotation,
      constants.upperRotation,
    );
    const upperPosition: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      parent.worldPosition,
      AutoMovieGeometryQuaternion.rotateVector(
        parent.worldRotation,
        constants.upperTranslation,
      ),
    );
    const lowerRotation: IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.multiply(
      upperRotation,
      constants.lowerRotation,
    );
    const lowerPosition: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      upperPosition,
      AutoMovieGeometryQuaternion.rotateVector(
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
      end: AutoMovieGeometryVector3.add(
        lowerPosition,
        AutoMovieGeometryQuaternion.rotateVector(
          lowerRotation,
          constants.effectorOffset,
        ),
      ),
      hinge: AutoMovieGeometryQuaternion.rotateVector(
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
