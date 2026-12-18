import { AutoMovieCoreModelCompiler } from "@automovie/core";

/**
 * The law of a signed sum of measures, which the model compiler computes: each
 * pair states a factor and the measure it takes.
 */
export function sumQuadrupedMeasures(
  ...terms: readonly (readonly [factor: number, value: number])[]
): number {
  return AutoMovieCoreModelCompiler.derive(
    {
      terms: terms.map(([factor], i) => ({
        factor,
        powers: { [`term${i}`]: 1 },
      })),
    },
    Object.fromEntries(terms.map(([, value], i) => [`term${i}`, value])),
  );
}
