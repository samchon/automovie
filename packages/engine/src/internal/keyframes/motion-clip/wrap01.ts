import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Wrap a cycle position into `[0, 1)`.
 */
export function wrap01(x: number): number {
  return AutoMovieEngineMath.positiveModulo(x, 1);
}
