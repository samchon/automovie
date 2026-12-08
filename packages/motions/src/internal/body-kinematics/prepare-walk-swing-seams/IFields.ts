import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * A foot's goal and toes in a posture.
 */
export interface IFields {
  goal: IAutoMovieHumanLimbGoal;
  toes: readonly [number, number, number];
}
