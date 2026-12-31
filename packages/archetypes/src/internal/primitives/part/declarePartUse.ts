import type { IAutoMoviePartUse } from "@automovie/interface";

/** Attach the instantiated part to its occurrence options. */
export function declarePartUse(
  part: IAutoMoviePartUse["part"],
  options?: Omit<IAutoMoviePartUse, "part">,
): IAutoMoviePartUse {
  return options !== undefined ? { ...options, part } : { part };
}
