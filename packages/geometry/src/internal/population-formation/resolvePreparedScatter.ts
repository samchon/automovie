import type { IAutoMoviePopulationLayoutScatter } from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import { prepareScatter } from "./prepareScatter";
import { resolveScatterPlace } from "./resolveScatterPlace";

/**
 * Resolve a scatter sampler for `(layout, seed)` reusing request-scoped region
 * preparation for all scatters and lazy seeded prefix state when `apart` is set.
 */
export function resolvePreparedScatter(
  layout: IAutoMoviePopulationLayoutScatter,
  seed: number,
  prepared?: IPopulationPreparedLayouts,
): ReturnType<typeof prepareScatter> {
  if (layout.apart === undefined) {
    const place = resolveScatterPlace(layout, prepared);
    return place === null ? null : prepareScatter(layout, seed, place);
  }
  const bySeed = prepared?.scatters.get(layout);
  const existing = bySeed?.get(seed);
  if (existing !== undefined) return existing;
  const place = resolveScatterPlace(layout, prepared);
  if (place === null) return null;
  const scatter = prepareScatter(layout, seed, place);
  if (scatter !== null && prepared !== undefined) {
    let table = bySeed;
    if (table === undefined) {
      table = new Map();
      prepared.scatters.set(layout, table);
    }
    table.set(seed, scatter);
  }
  return scatter;
}
