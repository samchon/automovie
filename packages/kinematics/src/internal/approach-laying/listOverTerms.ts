import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurveTerm } from "./ICurveTerm";

/** The components of a curve that still runs, each as one term. */
export function listOverTerms(
  { times, width, coefficients }: IAutoMovieStagedCurve,
): readonly ICurveTerm[] {
  return Array.from({ length: width }, (_, c) => ({
    times,
    coefficients: Float64Array.from(
      { length: 4 * (times.length - 1) },
      (__, index) => coefficients[4 * (width * Math.floor(index / 4) + c) + (index % 4)]!,
    ),
    sizes: Float64Array.from({ length: width }, (__, one) => (one === c
      ? 1
      : 0)),
  }));
}
