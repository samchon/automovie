import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";

/** The two station derivatives are 1 / first and numerator / second. */
export function parameterJetTerms(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): [first: number, numerator: number, second: number] | null {
  if (parameter === undefined) return [1, 0, 1];
  if (parameter.type === "root") {
    const bottom: boolean = parameter.end === "bottom";
    const d: number = bottom
      ? station - parameter.pole
      : parameter.pole - station;
    return d === 0
      ? null
      : [2 * Math.sqrt(d), bottom ? -1 : 1, 4 * powBinary64(d, 1.5)];
  }
  const a: number = station - parameter.bottom;
  const b: number = parameter.top - station;
  if (a === 0 || b === 0) return null;
  const p: number = a * b;
  return [Math.sqrt(p), a - b, 2 * powBinary64(p, 1.5)];
}
