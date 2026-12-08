import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The flight segment's far end: its tail, or its point.
 */
export function end(
  state: IAutoMovieProjectileState,
  tip: IAutoMovieVector3 | undefined,
): IAutoMovieVector3 {
  return tip === undefined || state.rotation === undefined
    ? state.position
    : AutoMovieEngineVector3.add(
        state.position,
        AutoMovieEngineQuaternion.rotateVector(state.rotation, tip),
      );
}
