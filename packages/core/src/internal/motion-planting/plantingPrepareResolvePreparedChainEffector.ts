import {
  IAutoMovieVector3,
  type IAutoMovieChainBone,
  type IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/AutoMovieCoreVector3";

/**
 * Prepare a chain's effector, read from the mid frame its candidate joints give
 * (`prepareResolvePreparedChainLower`).
 */
export function plantingPrepareResolvePreparedChainEffector(
  prepared: Pick<IAutoMoviePreparedChainPlant, "effectorOffset">,
): (lower: IAutoMovieChainBone) => IAutoMovieVector3 {
  const { effectorOffset } = prepared;
  return (lower: IAutoMovieChainBone): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      lower.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(
        lower.worldRotation,
        effectorOffset,
      ),
    );
}
