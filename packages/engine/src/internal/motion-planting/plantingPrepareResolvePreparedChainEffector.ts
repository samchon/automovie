import {
  IAutoMovieVector3,
  type IAutoMovieChainBone,
  type IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/**
 * Prepare a chain's effector, read from the mid frame its candidate joints give
 * (`prepareResolvePreparedChainLower`).
 */
export function plantingPrepareResolvePreparedChainEffector(
  prepared: Pick<IAutoMoviePreparedChainPlant, "effectorOffset">,
): (lower: IAutoMovieChainBone) => IAutoMovieVector3 {
  const { effectorOffset } = prepared;
  return (lower: IAutoMovieChainBone): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      lower.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        lower.worldRotation,
        effectorOffset,
      ),
    );
}
