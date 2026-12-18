import type { IAutoMovieEnvironmentGrade } from "@automovie/interface";

/**
 * The width beyond an area's edge kept at its height: the stated margin, or else
 * the inner half of its shoulder.
 *
 * @param grade The area's grade.
 * @param shoulder The shoulder where the grade states neither, metres.
 */
export function readTerrainMargin(
  { margin, shoulder: stated }: IAutoMovieEnvironmentGrade,
  shoulder: number = 0,
): number {
  return margin ?? (stated ?? shoulder) / 2;
}
