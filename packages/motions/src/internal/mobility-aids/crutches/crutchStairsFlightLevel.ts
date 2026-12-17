import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICrutchStairsFlightClimb } from "./ICrutchStairsFlightClimb";
import { ON } from "./crutchStairsFlightLevel-operations/ON";

/**
 * How far ahead of the toes, and how high from the entry floor, a level's
 * foot or tip comes down: `ON` of its tread back from the front edge.
 *
 * @param climb The climb.
 * @param k The level, 0 for the entry floor.
 * @returns The offset, metres, z ahead and y up.
 */
export function crutchStairsFlightLevel(
  climb: ICrutchStairsFlightClimb,
  k: number,
): IAutoMovieVector3 {
  return k === 0
    ? { x: 0, y: 0, z: 0 }
    : {
        x: 0,
        y: climb.sign * k * climb.riser,
        z: climb.start + (k - 1 + ON) * climb.tread,
      };
}
