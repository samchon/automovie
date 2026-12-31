import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { AutoMovieGeometryConstructionRelativeTolerance } from "../../../geometry/construction/AutoMovieGeometryConstructionRelativeTolerance";
import { asinBinary64 } from "../../binary64/binary64Operations";
import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import { rootDistance } from "./rootDistance";

/**
 * Map a station to its source parameter.
 *
 * A station outside the domain by at most
 * `AutoMovieGeometryConstructionRelativeTolerance` of its span reads as the
 * endpoint.
 */
export function mapStation(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): number | null {
  if (parameter === undefined) return station;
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
    if (d < 0) return null;
    return (parameter.end === "bottom" ? 1 : -1) * rootDistance(d, station, parameter.pole);
  }
  const a: number = within(station - parameter.bottom);
  const b: number = within(parameter.top - station);
  if (a < 0 || b < 0) return null;
  const near: number = Math.min(a, b);
  const share: number = near / extent;
  // A representable angle can have a squared half-sine below the normal range.
  const sine: number = near > 0 && share < MINIMUM_NORMAL_BINARY64
    ? Math.sqrt(near) / Math.sqrt(extent)
    : Math.sqrt(share);
  const angle: number = 2 * asinBinary64(sine);
  return a <= b ? angle : Math.PI - angle;
}
