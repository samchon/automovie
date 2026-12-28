import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

/** A band for the trial of a size whose family publishes none, metres unless stated. */
export function trialBand(
  minimum: number,
  maximum: number,
  unit: AutoMovieModelUnit = "m",
): IAutoMovieModelBand {
  return {
    minimum,
    maximum,
    unit,
    source: { type: "estimate", reason: "The trial's own sizes, which no maker publishes." },
  };
}
