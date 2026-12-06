import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * A pinned foot's goal, and its toes when they bear.
 */
export interface IPinned {
  toes: readonly [number, number, number] | undefined;
  goal: IAutoMovieHumanLimbGoal;
}
