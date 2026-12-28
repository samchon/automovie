import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { middling } from "./middling";

/** Each published size, or the middle of its published range. */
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
    if (figure !== undefined && ("value" in figure || "minimum" in figure))
      sizes[name] = middling(figure);
  }
  return sizes as Partial<Record<Name, number>>;
}
