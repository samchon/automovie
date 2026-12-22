import type { IFloorBearing } from "./IFloorBearing";

/** What bears between two neighbouring stages. */
export interface IFloorSpan {
  /** The parts that bear from the first stage to the second, as the first one has them. */
  through: readonly IFloorBearing[];

  /** Those of them that lead the root: trunk and shins before feet, feet before hands. */
  lead: readonly IFloorBearing[];

  /** Whether no part is common to both stages, so the body turns over its own surface. */
  turning: boolean;
}
