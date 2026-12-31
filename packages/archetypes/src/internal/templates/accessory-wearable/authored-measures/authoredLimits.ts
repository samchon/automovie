import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * Limits of dimensions the author must state, each above zero, with the
 * geometric reason it is so.
 *
 * @param units The unit of every dimension of the family.
 * @param reasons The reason of each required dimension.
 * @returns The limits of exactly the dimensions that have a reason.
 */
export function authoredLimits<D extends string>(
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  reasons: Readonly<Partial<Record<D, string>>>,
): Partial<Record<D, IAutoMovieModelLimit<D>>> {
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  for (const dimension of Object.keys(reasons) as D[]) {
    const reason: string | undefined = reasons[dimension];
    if (reason !== undefined)
      limits[dimension] = authoredLimit(units[dimension], reason);
  }
  return limits;
}
