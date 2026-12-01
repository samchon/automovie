import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { preferHumanArmPlannedAxis } from "./preferHumanArmPlannedAxis";

/*
 * Every family at its axes' preferred values: the choice the search reads
 * first.
 * Parameter families: The families, by key.
 * Returns: The values, by key.
 */
export function humanArmPlannedChoicePreferred(
  families: ReadonlyMap<string, IAutoMovieHumanLimbGoal.IFamily>,
): Map<string, number[]> {
  return new Map(
    [...families].map(
      ([key, family]: [string, IAutoMovieHumanLimbGoal.IFamily]): [
        string,
        number[],
      ] => [key, family.axes.map(preferHumanArmPlannedAxis)],
    ),
  );
}
