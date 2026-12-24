import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
} from "@automovie/interface";

export function modelBand(
  input: IAutoMovieModelBand | IAutoMovieModelFigures,
): IAutoMovieModelBand {
  if ("provisional" in input && input.provisional)
    throw new RangeError(`Provisional measurements in ${input.source}`);
  if ("minimum" in input) return input;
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
    throw new RangeError(`Missing or inconsistent observations in ${input.source}`);
  return {
    unit: input.unit,
    source: input.source,
    minimum: input.least ?? minimum,
    maximum: input.most ?? maximum,
  };
}
