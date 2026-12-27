import type { IAutoMovieEnvironmentSteps } from "@automovie/interface";

/** The height of each step where a flight states them, or `undefined` where they are alike. */
export function statedRises(
  { rises }: IAutoMovieEnvironmentSteps,
): readonly number[] | undefined {
  return rises?.length && rises.every((height) => height > 0)
    ? rises
    : undefined;
}
