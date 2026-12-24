import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * Limits by which a kind the author did not choose names the sizes that it alone
 * has. A size nothing names is taken in silence, and one that only an option
 * not chosen names is reported.
 *
 * @param units The unit of every dimension of the family.
 * @param own The sizes of the chosen kind.
 * @param other The sizes of the kind not chosen.
 * @param reason Why the other kind has them.
 * @returns The limits of exactly the sizes the chosen kind lacks.
 */
export function foreignLimits<D extends string>(
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  own: readonly D[],
  other: readonly D[],
  reason: string,
): Partial<Record<D, IAutoMovieModelLimit<D>>> {
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  for (const key of other)
    if (!own.includes(key)) limits[key] = authoredLimit(units[key], reason);
  return limits;
}
