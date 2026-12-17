import type { IAutoMovieTransform } from "@automovie/interface";

import type { IPassageLeg } from "./IPassageLeg";

/** A passage between its two landings. */
export interface IPassagePlan {
  /**
   * Its lower end for stairs and its `from` end otherwise, `+Z` along the plan
   * toward the other end.
   */
  readonly foot: IAutoMovieTransform;

  /** The deck, or each step from the foot up. */
  readonly legs: readonly IPassageLeg[];
}
