import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { authoredLimit } from "../authored-measures/authoredLimit";

/**
 * The draw of a family whose dimensions are all authored: each one is required,
 * above zero, and none is sampled.
 */
export function authoredDraw<D extends string>(
  family: string,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  fixed: Readonly<Partial<Record<D, number | undefined>>>,
  seed: number | undefined,
  constraints?: readonly IAutoMovieModelConstraint<D>[],
): IAutoMovieModelDraw<D> {
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  for (const key of Object.keys(units) as D[])
    limits[key] = authoredLimit(units[key], `The object has a ${key}.`);
  return { family, units, seed, fixed, limits, constraints };
}
