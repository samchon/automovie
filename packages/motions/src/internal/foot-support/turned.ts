import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * A foot's rotation, turned with the support that carries it.
 */
export function turned(
  rotation: IAutoMovieQuaternion,
  carry: IAutoMovieMotionHumanSupportCarry.ICarry | undefined,
): IAutoMovieQuaternion {
  return carry === undefined
    ? rotation
    : AutoMovieCoreQuaternion.multiply(carry.turn, rotation);
}
