import type { IAutoMoviePopulationLayoutScatter } from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import { prepareScatter } from "./prepareScatter";

/**
 * Resolve a scatter sampler for `(layout, seed)` reusing request-scoped region
 * preparation for all scatters and lazy seeded prefix state when `apart` is set.
 */
export function resolvePreparedScatter(
  layout: IAutoMoviePopulationLayoutScatter,
  seed: number,
  prepared?: IPopulationPreparedLayouts,
): ReturnType<typeof prepareScatter> {
  return prepared === undefined
    ? prepareScatter(layout, seed)
    : prepared.scatter(layout, seed);
}
