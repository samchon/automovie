import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * A leg's goal at an action second, its foot locked.
 */
export type LockedGoal = (
  goal: IAutoMovieHumanLimbGoal,
  t: number,
) => IAutoMovieHumanLimbGoal;
