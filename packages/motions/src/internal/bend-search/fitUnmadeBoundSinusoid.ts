import { AutoMovieCoreSwivelArcs } from "@automovie/core";
import type { IAutoMovieSwivelArcs } from "@automovie/interface";

/**
 * A sinusoid fitted from its values at the parameter's 0, 90 and 180 degrees.
 */
export function fitUnmadeBoundSinusoid(
  values: number[],
): IAutoMovieSwivelArcs.ISinusoid {
  return AutoMovieCoreSwivelArcs.fitted(values[0]!, values[1]!, values[2]!);
}
