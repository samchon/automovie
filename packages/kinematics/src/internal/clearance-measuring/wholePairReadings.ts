import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IKnownPair } from "./IKnownPair";

/**
 * Restore the order of one complete search after link readings were joined.
 * Only the complete set of brackets accounts for the clear spaces between them.
 */
export function wholePairReadings(
  entries: readonly AutoMovieKinematicsClearanceMeasuring.IUnitMeasurement[],
  { start, end }: IAutoMovieMotionInterval,
  searches: AutoMovieKinematicsClearanceMeasuring.IMeasurements["searches"],
): readonly IKnownPair[] | null {
  if (entries.length === 0) return null;
  const first = entries[0]!.proof;
  const origin = first && searches?.get(first);
  if (entries.length > 1 && !origin) return null;
  const whole: IKnownPair[] = [];
  for (const { clearance, proof } of entries) {
    const entry = proof && searches?.get(proof);
    if (proof === undefined || (proof.budgeted && !entry) ||
        entry?.search !== origin?.search || entry?.pair !== origin?.pair ||
        !Object.is(proof.domain.start, start) ||
        !Object.is(proof.domain.end, end) || proof.count !== entries.length ||
        !Number.isInteger(proof.index) || proof.index < 0 || proof.index >= entries.length ||
        whole[proof.index] !== undefined)
      return null;
    const { interval, answer, worst } = clearance;
    if (interval.start < start || interval.end > end || interval.end < interval.start)
      return null;
    if (answer === "clear" && (entries.length !== 1 || interval.start !== start || interval.end !== end))
      return null;
    if (answer === "below" &&
        (worst === null || worst < interval.start || worst > interval.end || clearance.least === null))
      return null;
    whole[proof.index] = answer !== "below" ? clearance : {
      ...clearance,
      ...(proof.startsBelow === undefined ? {} : { startsBelow: proof.startsBelow }),
      ...(proof.endsBelow === undefined ? {} : { endsBelow: proof.endsBelow }),
    };
  }
  return whole;
}
