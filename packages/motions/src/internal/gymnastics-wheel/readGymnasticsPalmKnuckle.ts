import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read the laid knuckle position that defines the palm's turning point. */
export function readGymnasticsPalmKnuckle(
  hand: IAutoMovieResolvedBone,
  middle: IAutoMovieResolvedBone,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(hand.worldRotation),
    AutoMovieEngineVector3.subtract(middle.worldPosition, hand.worldPosition),
  );
}
