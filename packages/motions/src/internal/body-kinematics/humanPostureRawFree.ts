import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * Whether the goal is free: it sets none of the declared contact, plant,
 * reference or collider contexts, which require ordinary solving.
 */
export function humanPostureRawFree(goal: IAutoMovieHumanLimbGoal): boolean {
  return (
    goal.bendPlaced === undefined &&
    goal.elbow === undefined &&
    goal.planted === undefined &&
    goal.contact === undefined &&
    goal.limits === undefined &&
    goal.on === undefined &&
    goal.reference === undefined &&
    goal.seed === undefined &&
    goal.clear === undefined &&
    goal.clearExternal === undefined &&
    goal.rests === undefined &&
    goal.restsOwn === undefined &&
    goal.clearanceOn === undefined
  );
}
