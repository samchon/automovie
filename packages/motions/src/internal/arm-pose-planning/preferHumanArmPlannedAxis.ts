import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * An axis's preferred value: a range's `from`, a discrete axis's first value.
 */
export function preferHumanArmPlannedAxis(
  axis: IAutoMovieHumanLimbGoal.IAxis,
): number {
  return "values" in axis ? axis.values[0]! : axis.from;
}
