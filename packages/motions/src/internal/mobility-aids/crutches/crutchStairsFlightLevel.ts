import type { IAutoMovieVector3 } from "@automovie/interface";
import type { ICrutchStairsFlightClimb } from "./ICrutchStairsFlightClimb";

/*
 * How far ahead of the toes, and how high from the entry floor, a level's
 * foot or tip comes down: `ON` of its tread back from the front edge.
 * Parameter climb: The climb.
 * Parameter k: The level, 0 for the entry floor.
 * Returns: The offset, metres, z ahead and y up.
 */
export function crutchStairsFlightLevel(climb: ICrutchStairsFlightClimb, k: number): IAutoMovieVector3 {
  return k === 0
    ? { x: 0, y: 0, z: 0 }
    : {
        x: 0,
        y: climb.sign * k * climb.riser,
        z: climb.start + (k - 1 + ON) * climb.tread,
      };
}

/*
 * Where on its tread a foot's ball and a crutch's tip come down, as a share of
 * the tread measured from its front edge back (provisional: the ball over the
 * tread's rear part, the toes inside its front edge).
 */
const ON: number = 0.7;
