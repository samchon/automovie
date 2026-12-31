import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { sinBinary64 } from "../../binary64/binary64Operations";
import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";

/** Invert an admitted in-span source parameter. */
export function station(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  x: number,
): number {
  if (parameter === undefined) return x;
  if (parameter.type === "root") {
    const sign: number = parameter.end === "bottom" ? 1 : -1;
    const square: number = x * x;
    // A square beyond binary64 may cancel the offset of a distant pole.
    return square === Infinity
      ? 2 * (parameter.pole / 2 + sign * (x / 2) * x)
      : parameter.pole + sign * square;
  }
  const span: number = parameter.top - parameter.bottom;
  const bottom: boolean = x <= Math.PI / 2;
  const sine: number = sinBinary64((bottom ? x : Math.PI - x) / 2);
  const square: number = sine * sine;
  const distance: number = square < MINIMUM_NORMAL_BINARY64
    ? span * sine * sine
    : span * square;
  return bottom ? parameter.bottom + distance : parameter.top - distance;
}
