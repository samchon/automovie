import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { ICurveTerm } from "./ICurveTerm";
import { readTerm } from "./readTerm";

/** Values and rates of all terms together at a second. */
export function sumTerms(
  terms: readonly ICurveTerm[],
  width: number,
  second: number,
  side: AutoMovieCompilerSide,
): { readonly values: Float64Array; readonly rates: Float64Array } {
  const values: Float64Array = new Float64Array(width);
  const rates: Float64Array = new Float64Array(width);
  for (const term of terms) {
    const [value, rate] = readTerm(term, second, side);
    for (let c: number = 0; c < width; ++c) {
      values[c] = values[c]! + term.sizes[c]! * value;
      rates[c] = rates[c]! + term.sizes[c]! * rate;
    }
  }
  return { values, rates };
}
