import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

/** A literal factor and the values it multiplies. */
type Term = readonly [factor: number, ...values: number[]];

/**
 * State a sum of products of a family's values as one law and have the compiler
 * evaluate it: `[0.5, width]` is half the width, and `[1, height], [-0.5, rail]`
 * the height less half a rail.
 *
 * @param terms Each term's factor, followed by the values it multiplies.
 * @returns The sum, in the unit the values give it.
 */
export function sumArchetypeTerms(...terms: readonly Term[]): number {
  const values: Record<string, number> = {};
  const law: IAutoMovieModelLaw = {
    terms: terms.map(([factor, ...product], term) => ({
      factor,
      powers: Object.fromEntries(
        product.map((value, place) => {
          const name: string = `value${term}of${place}`;
          values[name] = value;
          return [name, 1];
        }),
      ),
    })),
  };
  return AutoMovieCoreModelCompiler.derive(law, values);
}
