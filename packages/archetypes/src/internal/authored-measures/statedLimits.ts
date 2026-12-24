import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * Limits, each above zero, of the sizes an author gave in place of their law.
 *
 * A dimension with a law reports a limit beside it, so the limit stands only
 * where `openLaws` leaves the law out.
 *
 * @param stated The sizes the author gave; an undefined one keeps its law.
 * @param units The unit of every dimension of the family.
 * @param reasons Why each such size is above zero.
 * @returns The limits of exactly the stated sizes.
 */
export function statedLimits<D extends string>(
  stated: Readonly<Partial<Record<D, number | undefined>>>,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  reasons: Readonly<Partial<Record<D, string>>>,
): Partial<Record<D, IAutoMovieModelLimit<D>>> {
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  for (const key of Object.keys(reasons) as D[]) {
    const reason: string | undefined = reasons[key];
    if (reason !== undefined && stated[key] !== undefined)
      limits[key] = authoredLimit(units[key], reason);
  }
  return limits;
}
