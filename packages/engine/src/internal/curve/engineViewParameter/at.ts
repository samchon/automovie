import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";
import { AutoMovieEngineConstructionRelativeTolerance } from "../../../geometry/AutoMovieEngineConstructionRelativeTolerance";

/**
 * Map a station to its source parameter.
 *
 * A station outside the domain by at most
 * `AutoMovieEngineConstructionRelativeTolerance` of its span reads as the
 * endpoint.
 */
export function at(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): number {
  if (parameter === undefined) return station;
  const extent: number =
    parameter.type === "root"
      ? Math.max(Math.abs(parameter.pole), Math.abs(station))
      : parameter.top - parameter.bottom;
  function within(gap: number): number {
    return gap < 0 &&
      gap >= -AutoMovieEngineConstructionRelativeTolerance * extent
      ? 0
      : gap;
  }
  if (parameter.type === "root") {
    const d: number = within(
      parameter.end === "bottom"
        ? station - parameter.pole
        : parameter.pole - station,
    );
    if (d < 0) throw outside(parameter, station);
    return (parameter.end === "bottom" ? 1 : -1) * Math.sqrt(d);
  }
  const a: number = within(station - parameter.bottom);
  const b: number = within(parameter.top - station);
  if (a < 0 || b < 0) throw outside(parameter, station);
  const span: number = parameter.top - parameter.bottom;
  return a <= b
    ? 2 * Math.asin(Math.sqrt(a / span))
    : Math.PI - 2 * Math.asin(Math.sqrt(b / span));
}

/** Refuse a station outside a source parameter's domain. */
function outside(
  parameter: IAutoMovieConstructionOutlineParameter,
  station: number,
): Error {
  return new Error(
    parameter.type === "root"
      ? `station ${station} lies past the ${parameter.end} root pole ${parameter.pole}`
      : `station ${station} lies outside the angle parameter [${parameter.bottom}, ${parameter.top}]`,
  );
}
