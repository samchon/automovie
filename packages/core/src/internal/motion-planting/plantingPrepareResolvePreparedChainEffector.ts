import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import {
  IAutoMovieVector3,
  type IAutoMovieChainBone,
  type IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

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
      AutoMovieGeometryQuaternion.rotateVector(lower.worldRotation, effectorOffset),
    );
}
