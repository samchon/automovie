import type { IAutoMovieTolerance } from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";
import { ASSUMED_TOLERANCE } from "./ASSUMED_TOLERANCE";
import type { StagedFinding } from "./StagedFinding";

/**
 * The tolerance by which a way is written, with those of the engine where one allows nothing.
 *
 * An arc is no cubic and neither is a cubic of a cubic, so a way always misses its true form by
 * something.
 *
 * @param producer Name of the service that asks.
 * @param findings Gets what was put in the place of a stated tolerance.
 */
export function settleTolerance(
  tolerance: IAutoMovieTolerance,
  producer: string,
  findings: StagedFinding[],
): IAutoMovieTolerance {
  const settle = (unit: "distance" | "angle"): number => {
    if (tolerance[unit] > 0) return tolerance[unit];
    findings.push(...refuseWay(producer, {
      kind: "range",
      value: tolerance[unit],
      expected: "A tolerance above 0",
      reason: `A way is written as cubics, which miss an arc by something, and a tolerance of ${tolerance[unit]} allows nothing. ${ASSUMED_TOLERANCE[unit]} is taken.`,
      fix: "State a tolerance above 0.",
    }, ["tolerance", unit]).errors);
    return ASSUMED_TOLERANCE[unit];
  };
  return { ...tolerance, distance: settle("distance"), angle: settle("angle") };
}
