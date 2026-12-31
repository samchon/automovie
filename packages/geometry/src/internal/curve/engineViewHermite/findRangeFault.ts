import type {
  IAutoMovieConstructionOutlineRange,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { missGeometry } from "../../geometry-result/missGeometry";

/** Find a declared range whose bounds cross, or return null. */
export function findRangeFault(
  range: IAutoMovieConstructionOutlineRange | undefined,
): IAutoMovieGeometryError | null {
  return range !== undefined &&
    range.minimum !== null &&
    range.maximum !== null &&
    range.minimum > range.maximum
    ? missGeometry("surface", "source range needs ordered bounds or null unbounded sides", {
        path: "$input.range",
        value: range,
      })
    : null;
}
