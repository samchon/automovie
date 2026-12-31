import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { PartMeasure } from "./PartMeasure";
import { middling } from "./middling";

/** Each published size, or the middle of its published range or observation set. */
export function middled<Name extends string>(
  figures: Readonly<
    Partial<
      Record<Name, IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures<Name>>
    >
  >,
): Readonly<Partial<Record<Name, PartMeasure>>> {
  const sizes: Record<string, PartMeasure> = {};
  for (const name of Object.keys(figures) as Name[]) {
    const figure = figures[name];
    if (figure === undefined) continue;
    const value: PartMeasure | undefined = middling(figure);
    if (value !== undefined) sizes[name] = value;
  }
  return sizes as Partial<Record<Name, PartMeasure>>;
}
