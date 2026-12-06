import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A stance the take relation asks: the pelvis's floor point and the
 * leaf's turn about the vertical since the take, degrees.
 */
export interface IHumanTravelLeafWalkStance {
  at: IAutoMovieVector3;
  turn: number;
}
