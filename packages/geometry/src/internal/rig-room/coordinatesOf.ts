import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** List the coordinates that a sum reads, each once: its own ones and those that multiply a term. */
export function coordinatesOf(
  { coordinates, times }: IAutoMovieResolvedRig.ISum,
): readonly number[] {
  return [...new Set([...coordinates, ...(times ?? [])])].filter(
    (one) => one >= 0,
  );
}
