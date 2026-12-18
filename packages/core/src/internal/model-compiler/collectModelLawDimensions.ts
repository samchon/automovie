import type { IAutoMovieModelLaw } from "@automovie/interface";

/** Add every dimension a law's terms read to a set. */
export function collectModelLawDimensions(
  terms: readonly IAutoMovieModelLaw.ITerm[],
  names: Set<string>,
): void {
  for (const {
    powers = {},
    exponent = [],
    above = {},
    cosines = {},
  } of terms) {
    for (const [name, power] of Object.entries(powers))
      if (power !== undefined) names.add(name);
    for (const [name, power] of Object.entries(cosines))
      if (power !== undefined) names.add(name);
    for (const [name, threshold] of Object.entries(above))
      if (threshold !== undefined) names.add(name);
    collectModelLawDimensions(exponent, names);
  }
}
