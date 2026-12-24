import type {
  AutoMovieModelUnit,
  IAutoMovieModelChoice,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";

/**
 * Which of the read models an object is, or that it is its author's own, the
 * `specimen`.
 *
 * The specimen stands beside the models and asks for each of its measures. So a
 * seed draws a read model unless the author has stated all of them, and no builder
 * has to ask which of the two it holds.
 *
 * @param value The author's choice; left to the seed when absent.
 * @param models The figures of each read model, by its name.
 * @param units The family's units.
 * @param own What the author of a specimen states: the reason a measure is above
 *   zero, or its limit where it has another.
 * @param beside What a read model has beside its figures, such as its bands or the
 *   choices of its maker.
 * @returns The choice, for an axis of the family's draw.
 */
export function modelChoice<D extends string>(
  value: string | undefined,
  models: Readonly<Record<string, Readonly<Partial<Record<D, number>>>>>,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  own: Readonly<Partial<Record<D, string | IAutoMovieModelLimit<D>>>>,
  beside: Readonly<
    Record<string, Omit<IAutoMovieModelOption<D>, "figures">>
  > = {},
): IAutoMovieModelChoice<D> {
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  for (const key of Object.keys(own) as D[]) {
    const row: string | IAutoMovieModelLimit<D> | undefined = own[key];
    if (row !== undefined)
      limits[key] =
        typeof row === "string" ? authoredLimit<D>(units[key], row) : row;
  }
  const options: Record<string, IAutoMovieModelOption<D>> = {
    specimen: { limits },
  };
  for (const [name, figures] of Object.entries(models))
    options[name] = { ...beside[name], figures };
  return { value, options };
}
