import type { IAutoMovieTolerance } from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "./StagedFinding";

/**
 * What is taken where a tolerance is not above 0: a millimetre, and the angle by which a point
 * at 0.6 m from its joint moves as far.
 */
const OWN: Readonly<Record<"distance" | "angle", number>> = {
  distance: 0.001,
  angle: 0.1,
};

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
      reason: `A way is written as cubics, which miss an arc by something, and a tolerance of ${tolerance[unit]} allows nothing. ${OWN[unit]} is taken.`,
      fix: "State a tolerance above 0.",
    }, ["tolerance", unit]).errors);
    return OWN[unit];
  };
  return { ...tolerance, distance: settle("distance"), angle: settle("angle") };
}
