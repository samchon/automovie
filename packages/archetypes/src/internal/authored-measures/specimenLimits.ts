import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * The limits of a specimen beside read models: each size that a model's row
 * gives is one the specimen's author states.
 *
 * @param rows What the read models give, by dimension.
 * @param units The family's units.
 * @param settled The dimensions the draw bounds or fills in for every model, and
 *   so for the specimen too.
 * @returns The limits, each above zero.
 */
export function specimenLimits<D extends string>(
  rows: readonly Readonly<Partial<Record<D, unknown>>>[],
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  settled: Iterable<string> = [],
): Partial<Record<D, IAutoMovieModelLimit<D>>> {
  const known: ReadonlySet<string> = new Set(settled);
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  for (const row of rows)
    for (const key of Object.keys(row) as D[])
      if (row[key] !== undefined && !known.has(key))
        limits[key] ??= authoredLimit(units[key], `The specimen has a ${key}.`);
  return limits;
}
