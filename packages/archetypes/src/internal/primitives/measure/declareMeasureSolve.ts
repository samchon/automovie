import type { IAutoMovieModelSolve } from "@automovie/interface";

/** State an inverse measurement without solving for the open size. */
export function declareMeasureSolve<Dimension extends string>(
  input: Omit<IAutoMovieModelSolve<Dimension>, "type">,
): IAutoMovieModelSolve<Dimension> {
  return { type: "solve", ...input };
}
