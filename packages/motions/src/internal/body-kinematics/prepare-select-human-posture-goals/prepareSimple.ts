import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * Admit only the fields whose free-world independence the selector proves.
 */
export function prepareSimple(
  allowContact: boolean,
): (goal: IAutoMovieHumanLimbGoal) => boolean {
  return (goal: IAutoMovieHumanLimbGoal): boolean =>
    goal.elbow === undefined &&
    goal.limits === undefined &&
    goal.on === undefined &&
    goal.reference === undefined &&
    goal.seed === undefined &&
    goal.clear === undefined &&
    goal.clearExternal === undefined &&
    goal.rests === undefined &&
    goal.restsOwn === undefined &&
    goal.clearanceOn === undefined &&
    (allowContact ||
      (goal.contact === undefined &&
      goal.planted === undefined));
}
