import type { IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { middling } from "./middling";

/** Each published size, or the middle of its published range. */
export function middled<Name extends string>(
  figures: Readonly<Partial<Record<Name, IAutoMovieModelBand | IAutoMovieModelValue>>>,
): Readonly<Partial<Record<Name, number>>> {
  const sizes: Record<string, number> = {};
  for (const name of Object.keys(figures) as Name[]) {
    const figure: IAutoMovieModelBand | IAutoMovieModelValue | undefined = figures[name];
    if (figure !== undefined) sizes[name] = middling(figure);
  }
  return sizes as Partial<Record<Name, number>>;
}
