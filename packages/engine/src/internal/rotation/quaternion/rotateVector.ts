import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { readRotatedVector } from "../readRotatedVector";

/**
 * Rotate a vector by a unit quaternion and return a fresh vector.
 *
 * Normalize the quaternion first if its unit length is unknown. The direct
 * formula is retained for representable components even when a separate
 * component needs overflow recovery.
 */
export function rotateVector(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  return readRotatedVector(q, v, AutoMovieEngineVector3.create, undefined);
}
