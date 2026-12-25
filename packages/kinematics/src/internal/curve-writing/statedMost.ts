import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

/** The greatest value that a stated number has at its keys, or the number itself. */
export function statedMost(
  scalar: AutoMovieResolvedNumbers<IAutoMovieStagingScalar>,
): number {
  return typeof scalar === "number"
    ? scalar
    : Math.max(...scalar.keys.map(({ value }) => value));
}
