import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { AutoMovieGeometryConstructionRelativeTolerance } from "../../../geometry/construction/AutoMovieGeometryConstructionRelativeTolerance";
import { outsideParameter } from "./outsideParameter";
import { asinBinary64 } from "../../binary64/binary64Operations";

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
  if (parameter === undefined) return station;
  if (!Number.isFinite(station)) throw outsideParameter(parameter, station);
  const extent: number =
    parameter.type === "root"
      ? Math.max(Math.abs(parameter.pole), Math.abs(station))
      : parameter.top - parameter.bottom;
  function within(gap: number): number {
    return gap < 0 &&
      gap >= -AutoMovieGeometryConstructionRelativeTolerance * extent
      ? 0
      : gap;
  }
  if (parameter.type === "root") {
    const d: number = within(
      parameter.end === "bottom"
        ? station - parameter.pole
        : parameter.pole - station,
    );
    if (d < 0) throw outsideParameter(parameter, station);
    return (parameter.end === "bottom" ? 1 : -1) * Math.sqrt(d);
  }
  const a: number = within(station - parameter.bottom);
  const b: number = within(parameter.top - station);
  if (a < 0 || b < 0) throw outsideParameter(parameter, station);
  return a <= b
    ? 2 * asinBinary64(Math.sqrt(a / extent))
    : Math.PI - 2 * asinBinary64(Math.sqrt(b / extent));
}
