import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** The rest value of each coordinate. */
export function restValues(
  { coordinates }: IAutoMovieResolvedRig,
): Float64Array {
  return Float64Array.from(coordinates, ({ rest }): number => rest);
}
