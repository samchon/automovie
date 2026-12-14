import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
    : AutoMovieCoreVector3.add(
        state.position,
        AutoMovieCoreQuaternion.rotateVector(state.rotation, tip),
      );
}
