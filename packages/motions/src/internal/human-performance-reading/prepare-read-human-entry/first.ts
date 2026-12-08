import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The one-sided first difference of three samples, newest first.
 */
export function first(
  samples: readonly IAutoMovieVector3[],
  step: number,
): IAutoMovieVector3 {
  function rate(axis: "x" | "y" | "z"): number {
    return (
      (3 * samples[0]![axis] - 4 * samples[1]![axis] + samples[2]![axis]) /
      (2 * step)
    );
  }
  return { x: rate("x"), y: rate("y"), z: rate("z") };
}
