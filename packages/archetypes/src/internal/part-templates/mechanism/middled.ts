import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { middling } from "./middling";

/** Each published size, or the middle of its published range or observation set. */
export function middled<Name extends string>(
  figures: Readonly<
    Partial<
      Record<Name, IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures<Name>>
    >
  >,
): Readonly<Partial<Record<Name, number>>> {
  const sizes: Record<string, number> = {};
  for (const name of Object.keys(figures) as Name[]) {
    const figure = figures[name];
    if (figure === undefined) continue;
    const value: number | undefined = middling(figure);
    if (value !== undefined) sizes[name] = value;
  }
  return sizes as Partial<Record<Name, number>>;
}
