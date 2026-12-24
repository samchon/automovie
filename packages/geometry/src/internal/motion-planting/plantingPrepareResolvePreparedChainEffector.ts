import type {
  IAutoMovieChainBone,
  IAutoMoviePreparedChainPlant,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

/**
 * Prepare a chain's effector, read from the mid frame its candidate joints give
 * (`prepareResolvePreparedChainLower`).
 */
export function plantingPrepareResolvePreparedChainEffector(
  prepared: Pick<IAutoMoviePreparedChainPlant, "effectorOffset">,
): (lower: IAutoMovieChainBone) => IAutoMovieVector3 {
  const { effectorOffset } = prepared;
  return (lower: IAutoMovieChainBone): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.add(
      lower.worldPosition,
      AutoMovieGeometryQuaternion.rotateVector(
        lower.worldRotation,
        effectorOffset,
      ),
    );
}
