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
 * The draw of a family of several kinds whose dimensions are authored: each
 * kind requires its own dimensions, except those with a measured band or a
 * law, and reports those of the others.
 */
export function authoredKindDraw<D extends string, K extends string>(
  family: string,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  kinds: Readonly<Record<K, readonly D[]>>,
  kind: K,
  fixed: Readonly<Partial<Record<D, number | undefined>>>,
  seed: number | undefined,
  constraints?: readonly IAutoMovieModelConstraint<D>[],
  bands?: Readonly<
    Record<K, Readonly<Partial<Record<D, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  >,
  laws?: IAutoMovieModelDraw<D>["laws"],
): IAutoMovieModelDraw<D> {
  const options = {} as Record<
    K,
    {
      bands?: Readonly<Partial<Record<D, IAutoMovieModelBand | IAutoMovieModelValue>>>;
      limits: Partial<Record<D, IAutoMovieModelLimit<D>>>;
    }
  >;
  for (const name of Object.keys(kinds) as K[]) {
    const measured:
      | Readonly<Partial<Record<D, IAutoMovieModelBand | IAutoMovieModelValue>>>
      | undefined = bands?.[name];
    const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
    for (const key of kinds[name])
      if (measured?.[key] === undefined && laws?.[key] === undefined)
        limits[key] = authoredLimit(units[key], `A ${name} has a ${key}.`);
    options[name] = { bands: measured, limits };
  }
  return {
    family,
    units,
    seed,
    fixed,
    choices: { kind: { value: kind, options } },
    laws,
    constraints,
  };
}
