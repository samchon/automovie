import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { authoredLimit } from "../authored-measures/authoredLimit";

/**
 * The draw of a family whose dimensions are authored: each one is required and
 * above zero, except those with a measured band or a law.
 */
export function authoredDraw<D extends string>(
  family: string,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  fixed: Readonly<Partial<Record<D, number | undefined>>>,
  seed: number | undefined,
  constraints?: readonly IAutoMovieModelConstraint<D>[],
  bands?: Readonly<Partial<Record<D, IAutoMovieModelBand | IAutoMovieModelValue>>>,
  laws?: IAutoMovieModelDraw<D>["laws"],
): IAutoMovieModelDraw<D> {
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  for (const key of Object.keys(units) as D[])
    if (bands?.[key] === undefined && laws?.[key] === undefined)
      limits[key] = authoredLimit(units[key], `The object has a ${key}.`);
  return { family, units, seed, fixed, bands, limits, laws, constraints };
}
