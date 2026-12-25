import type { IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

/** The range that a published size covers; a single size is both of its ends. */
export function archetypeRange(
  size: IAutoMovieModelBand | IAutoMovieModelValue,
): IAutoMovieModelBand {
  if ("minimum" in size) return size;
  const { value, ...rest } = size;
  return { minimum: value, maximum: value, ...rest };
}
