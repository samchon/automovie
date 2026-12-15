import { humanPeriodicRailRangeOf } from "../../internal/shape-curves/periodic-rail-range/humanPeriodicRailRangeOf";

/** Read a conservative range for periodic Human rail controls. */
export namespace AutoMovieHumanPeriodicRailRange {
  /**
   * Conservative complete range of the existing periodic cubic, in its control units.
   */
  export function of(
    values: readonly number[],
  ): readonly [number, number] {
    return humanPeriodicRailRangeOf(values);
  }
}
