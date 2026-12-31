import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { mapStation } from "./mapStation";
import { outsideParameter } from "./outsideParameter";

/**
 * Map a station to its source parameter.
 *
 * A station outside the domain by at most
 * `AutoMovieGeometryConstructionRelativeTolerance` of its span reads as the
 * endpoint.
 */
export function at(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): number {
  const value: number | null = mapStation(parameter, station);
  if (value === null) throw outsideParameter(parameter!, station);
  return value;
}
