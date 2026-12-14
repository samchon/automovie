import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * First two parameter derivatives in station, `null` at a singular endpoint.
 */
export function jet(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): [number, number] | null {
  if (parameter === undefined) return [1, 0];
  if (parameter.type === "root") {
    const d: number =
      parameter.end === "bottom"
        ? station - parameter.pole
        : parameter.pole - station;
    return d === 0
      ? null
      : [
          1 / (2 * Math.sqrt(d)),
          (parameter.end === "bottom" ? -1 : 1) / (4 * powBinary64(d, 1.5)),
        ];
  }
  const a: number = station - parameter.bottom;
  const b: number = parameter.top - station;
  const p: number = a * b;
  return a === 0 || b === 0
    ? null
    : [1 / Math.sqrt(p), (a - b) / (2 * powBinary64(p, 1.5))];
}
