import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { angleGapDifference } from "./angleGapDifference";
import { rootDistance } from "./rootDistance";

/**
 * First two derivatives of station in the selected coordinate.
 *
 * Includes the finite pole limit; `null` outside the square root's domain.
 */
export function inverseJet(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): [number, number] | null {
  if (parameter === undefined) return [1, 0];
  if (parameter.type === "root") {
    const distance: number =
      parameter.end === "bottom"
        ? station - parameter.pole
        : parameter.pole - station;
    if (distance < 0) return null;
    return [2 * rootDistance(distance, station, parameter.pole), parameter.end === "bottom" ? 2 : -2];
  }
  const { bottom, top } = parameter;
  const a: number = station - bottom;
  const b: number = top - station;
  if (a < 0 || b < 0) return null;
  const delta: number = angleGapDifference(station, bottom, top, a, b);
  return [Math.sqrt(a) * Math.sqrt(b), delta === 0 ? 0 : -delta / 2];
}
