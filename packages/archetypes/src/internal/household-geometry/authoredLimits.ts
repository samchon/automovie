import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
} from "@automovie/interface";

/**
 * Limits of dimensions the author must state, each positive, with the geometric
 * reason it is so.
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
    const source = reasons[dimension];
    if (source !== undefined)
      limits[dimension] = {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: units[dimension],
        source,
      };
  }
  return limits;
}
