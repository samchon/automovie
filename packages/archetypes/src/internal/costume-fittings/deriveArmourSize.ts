import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

/**
 * A size of an armour shell that follows from its dimensions and the wearer's
 * measures. Where the law has no value, as for a measure left out, the size is
 * no number, which the model compiler reports on the declaration.
 */
export function deriveArmourSize<Name extends string>(
  terms: IAutoMovieModelLaw<Name>["terms"],
  values: Readonly<Record<Name, number>>,
): number {
  try {
    return AutoMovieCoreModelCompiler.derive({ terms }, values);
  } catch {
    return Number.NaN;
  }
}
