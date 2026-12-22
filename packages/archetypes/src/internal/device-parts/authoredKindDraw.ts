import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { authoredLimit } from "../authored-measures/authoredLimit";

/**
 * The draw of a family of several kinds whose dimensions are all authored: each
 * kind requires its own dimensions and refuses those of the others.
 */
export function authoredKindDraw<D extends string, K extends string>(
  family: string,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  kinds: Readonly<Record<K, readonly D[]>>,
  kind: K,
  fixed: Readonly<Partial<Record<D, number | undefined>>>,
  seed: number | undefined,
  constraints?: readonly IAutoMovieModelConstraint<D>[],
): IAutoMovieModelDraw<D> {
  const options = {} as Record<
    K,
    { limits: Partial<Record<D, IAutoMovieModelLimit<D>>> }
  >;
  for (const name of Object.keys(kinds) as K[]) {
    const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
    for (const key of kinds[name])
      limits[key] = authoredLimit(units[key], `A ${name} has a ${key}.`);
    options[name] = { limits };
  }
  return {
    family,
    units,
    seed,
    fixed,
    choices: { kind: { value: kind, options } },
    constraints,
  };
}
