import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";
import { sinBinary64 } from "../../binary64/binary64Operations";

/** Invert an admitted in-span source parameter. */
export function station(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  x: number,
): number {
  if (parameter === undefined) return x;
  if (parameter.type === "root")
    return parameter.pole + (parameter.end === "bottom" ? 1 : -1) * x * x;
  const span: number = parameter.top - parameter.bottom;
  return x <= Math.PI / 2
    ? parameter.bottom + span * sinBinary64(x / 2) ** 2
    : parameter.top - span * sinBinary64((Math.PI - x) / 2) ** 2;
}
