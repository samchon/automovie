import type { IAutoMoviePartCoat } from "@automovie/interface";

/** Normalize a swatch string or partial appearance into one coat. */
export function declarePartCoat(input: string | IAutoMoviePartCoat): IAutoMoviePartCoat {
  return typeof input === "string" ? { color: input } : { ...input };
}
