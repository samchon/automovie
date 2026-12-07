import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * A goal family's place among those a plan chooses the values of, -1 for one it
 * does not.
 */
export function placeHumanArmFamily(
  families: readonly IAutoMovieHumanLimbGoal.IFamily[],
  family: IAutoMovieHumanLimbGoal.IFamily,
): number {
  const identity: object | string = family.identity ?? family.key;
  return families.findIndex(
    (one: IAutoMovieHumanLimbGoal.IFamily): boolean =>
      (one.identity ?? one.key) === identity,
  );
}
