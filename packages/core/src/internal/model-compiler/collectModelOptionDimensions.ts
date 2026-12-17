import type { IAutoMovieModelOption } from "@automovie/interface";

/** Add every dimension an option and the choices under it declare to a set. */
export function collectModelOptionDimensions(
  option: IAutoMovieModelOption,
  names: Set<string>,
): void {
  for (const name of Object.keys(option.figures ?? {})) names.add(name);
  for (const name of Object.keys(option.bands ?? {})) names.add(name);
  for (const name of Object.keys(option.laws ?? {})) names.add(name);
  for (const name of Object.keys(option.unmeasured ?? {})) names.add(name);
  for (const choice of Object.values(option.choices ?? {}))
    for (const next of Object.values(choice.options))
      collectModelOptionDimensions(next, names);
}
