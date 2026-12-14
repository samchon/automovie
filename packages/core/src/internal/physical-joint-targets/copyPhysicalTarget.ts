import type { IAutoMovieSamplePhysicalTarget } from "@automovie/interface";

export function copyPhysicalTarget(
  source: IAutoMovieSamplePhysicalTarget.IResult,
): IAutoMovieSamplePhysicalTarget.IResult {
  /*
   * Own sample/pose containers before replacing their fields. Metric vector
   * values remain borrowed immutable inputs until replaced.
   */
  return { ...source, pose: { ...source.pose } };
}
