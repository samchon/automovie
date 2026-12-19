import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

/**
 * The compiler's sum of measures, each taken its declared number of times: a
 * length less a stroke, a half-width past a rim.
 *
 * @param terms Each declared factor and the measure it multiplies.
 * @returns The derived measure.
 */
export function combine(
  ...terms: readonly (readonly [factor: number, measure: number])[]
): number {
  const law: IAutoMovieModelLaw<string> = {
    terms: terms.map(([factor], index) => ({
      factor,
      powers: { [`m${index}`]: 1 },
    })),
  };
  return AutoMovieCoreModelCompiler.derive(
    law,
    Object.fromEntries(terms.map(([, measure], index) => [`m${index}`, measure])),
  );
}
