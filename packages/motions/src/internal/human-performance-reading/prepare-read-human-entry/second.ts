import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The one-sided second difference of three samples, newest first.
 */
export function second(
  samples: readonly IAutoMovieVector3[],
  step: number,
): IAutoMovieVector3 {
  function bend(axis: "x" | "y" | "z"): number {
    return (
      (samples[0]![axis] - 2 * samples[1]![axis] + samples[2]![axis]) /
      (step * step)
    );
  }
  return { x: bend("x"), y: bend("y"), z: bend("z") };
}
