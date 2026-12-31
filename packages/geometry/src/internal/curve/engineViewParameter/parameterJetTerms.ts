import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import { angleGapDifference } from "./angleGapDifference";
import { rootDistance } from "./rootDistance";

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
    if (d <= 0) return null;
    const root: number = rootDistance(d, station, parameter.pole);
    const sign: number = bottom ? -1 : 1;
    // Dividing the two factors separately avoids forming the cube of the root.
    return [2 * root, sign / (4 * root), d];
  }
  const { bottom, top } = parameter;
  const a: number = station - bottom;
  const b: number = top - station;
  if (a <= 0 || b <= 0) return null;
  const delta: number = angleGapDifference(station, bottom, top, a, b);
  const p: number = a * b;
  // Keep the ordinary evaluation order while both denominators are normal.
  const root: number = p >= MINIMUM_NORMAL_BINARY64 && p < Infinity
    ? Math.sqrt(p) : Math.sqrt(a) * Math.sqrt(b);
  const denominator: number = 2 * p * root;
  if (denominator >= MINIMUM_NORMAL_BINARY64 && denominator < Infinity)
    return [root, delta, denominator];
  // Divide (a-b)/(2ab sqrt(ab)) by the larger distance first. At the
  // midpoint the numerator vanishes even when a*b underflows.
  return [root, (delta / Math.max(a, b) / 2) / root, Math.min(a, b)];
}
