import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Compose a grip's rotation with its offset and normalize the resulting prop rotation. */
export function composeHumanGripRotation(
  hand: IAutoMovieQuaternion,
  offset: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(hand, offset),
  );
}
