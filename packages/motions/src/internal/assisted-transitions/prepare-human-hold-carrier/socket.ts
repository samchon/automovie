import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * The socket a mount names among the affordances a prop is posed with.
 */
export function socket(
  affordances: readonly IAutoMovieAffordance[],
  point: string,
): IAutoMovieAffordance | undefined {
  return affordances.find((a: IAutoMovieAffordance): boolean => a.id === point);
}
