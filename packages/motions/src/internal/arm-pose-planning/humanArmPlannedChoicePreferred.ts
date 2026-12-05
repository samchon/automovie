import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { preferHumanArmPlannedAxis } from "./preferHumanArmPlannedAxis";

/**
 * Every family at its axes' preferred values: the choice the search reads
 * first.
 * Parameter families: The families, by key.
 * Returns: The values, by key.
 */
export function humanArmPlannedChoicePreferred(
  families: readonly IAutoMovieHumanLimbGoal.IFamily[],
): number[][] {
  return families.map((family: IAutoMovieHumanLimbGoal.IFamily): number[] =>
    family.axes.map(preferHumanArmPlannedAxis),
  );
}
