import type { IAutoMovieModelOption } from "@automovie/interface";

/**
 * Each read model of a table as one option of a choice, in the table's order.
 *
 * @param models The figures of each read model, by its name.
 * @param beside What a read model has beside its figures, such as its bands, a
 *   limit of what its record leaves out or the choices of its maker.
 */
export function figureOptions<D extends string, Name extends string = string>(
  models: Readonly<Record<Name, Readonly<Partial<Record<D, number>>>>>,
  beside: Readonly<
    Partial<Record<Name, Omit<IAutoMovieModelOption<D>, "figures">>>
  > = {},
): Record<Name, IAutoMovieModelOption<D>> {
  const options: Partial<Record<Name, IAutoMovieModelOption<D>>> = {};
  for (const name of Object.keys(models) as Name[])
    options[name] = { ...beside[name], figures: models[name] };
  return options as Record<Name, IAutoMovieModelOption<D>>;
}
