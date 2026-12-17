import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

/**
 * The construction's sex coordinate: the end of the person's sex, +1 for a
 * woman and -1 for a man, a table choice rather than a blend.
 *
 * @param measures The person's resolved measures.
 */
export function humanBodyAnatomySexCoordinate(
  measures: IAutoMovieHumanBodyMeasures,
): number {
  return measures.sex === "female" ? 1 : -1;
}
