import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { sourceText } from "./sourceText";

/** The range a size is taken from; a single published size is a range without width. */
export function modelBand(
  input: IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures,
): IAutoMovieModelBand {
  if ("minimum" in input) return input;
  if ("value" in input) {
    const { value, ...rest } = input;
    return { minimum: value, maximum: value, ...rest };
  }
  let minimum: number = Infinity;
  let maximum: number = -Infinity;
  for (const row of Object.values(input.rows)) {
    const value: number | undefined = row?.[input.dimension];
    if (value === undefined) continue;
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
  }
  if (minimum > maximum || (input.least !== undefined && input.least > minimum)
    || (input.most !== undefined && input.most < maximum))
    throw new RangeError(`Missing or inconsistent observations in ${sourceText(input.source)}`);
  return {
    unit: input.unit,
    source: input.source,
    minimum: input.least ?? minimum,
    maximum: input.most ?? maximum,
  };
}
