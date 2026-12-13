import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * Tell whether `jet`'s quotients are representable at a station.
 *
 * Near a pole or endpoint the root underflows so far that dividing by it
 * overflows.
 */
export function jetRepresentable(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): boolean {
  if (parameter === undefined) return true;
  if (parameter.type === "root") {
    const d: number =
      parameter.end === "bottom"
        ? station - parameter.pole
        : parameter.pole - station;
    return (
      d === 0 ||
      (2 * Math.sqrt(d) >= 1 / Number.MAX_VALUE &&
        4 * powBinary64(d, 1.5) >= 1 / Number.MAX_VALUE)
    );
  }
  const a: number = station - parameter.bottom;
  const b: number = parameter.top - station;
  const p: number = a * b;
  return (
    a === 0 ||
    b === 0 ||
    (Math.sqrt(p) >= 1 / Number.MAX_VALUE &&
      2 * powBinary64(p, 1.5) >= Math.abs(a - b) / Number.MAX_VALUE)
  );
}
