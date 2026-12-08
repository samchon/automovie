import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The lowest joint's height by the seconds flown.
 */
export function prepareForceExchangeLowest(
  offsets: readonly IAutoMovieVector3[],
  path: (flown: number) => IAutoMovieVector3,
  turnIn: (flown: number) => IAutoMovieQuaternion,
): (flown: number) => number {
  return (flown: number): number => {
    const c: IAutoMovieVector3 = path(flown);
    const q: IAutoMovieQuaternion = turnIn(flown);
    let low: number = Number.POSITIVE_INFINITY;
    for (const offset of offsets)
      low = Math.min(
        low,
        c.y + AutoMovieEngineQuaternion.rotateVectorY(q, offset),
      );
    return low;
  };
}
