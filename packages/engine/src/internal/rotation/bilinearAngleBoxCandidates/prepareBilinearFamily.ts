import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { IBilinearFamilyReader } from "./IBilinearFamilyReader";
import type { IBilinearPoint } from "./IBilinearPoint";
import { RAD2DEG } from "../quaternion/RAD2DEG";

/**
 * Prepare one limiting family of the box, read for each reference and phase.
 */
export function prepareBilinearFamily(
  ranges: readonly [IAutoMovieAngleRange, IAutoMovieAngleRange],
  sign: 1 | -1,
): IBilinearFamilyReader {
  const minimum: number =
    ranges[0].min - sign * (sign === 1 ? ranges[1].max : ranges[1].min);
  const maximum: number =
    ranges[0].max - sign * (sign === 1 ? ranges[1].min : ranges[1].max);
  return (
    anchorX: number,
    anchorY: number,
    phase: number,
  ): readonly IBilinearPoint[] | null => {
    const phaseDegrees: number = 2 * phase * RAD2DEG;
    const first: number = Math.ceil((minimum - phaseDegrees) / 360);
    const last: number = Math.floor((maximum - phaseDegrees) / 360);
    const near: number = (anchorX - sign * anchorY - phaseDegrees) / 360;
    const below: number = Math.floor(near);
    const above: number = Math.ceil(near);
    if (above > Number.MAX_SAFE_INTEGER) return null;
    if (first > last) return [];
    const lowerIndex: number = Math.max(first, Math.min(last, below));
    const upperIndex: number = Math.max(first, Math.min(last, above));
    const points: IBilinearPoint[] = [];
    for (let choice: number = 0; choice < 2; choice++) {
      if (choice === 1 && upperIndex === lowerIndex) continue;
      const rawIndex: number = choice === 0 ? lowerIndex : upperIndex;

      // Set iteration canonicalized -0 to +0 before the intercept arithmetic.
      const index: number = rawIndex === 0 ? 0 : rawIndex;
      const intercept: number = phaseDegrees + 360 * index;
      const low: number = Math.max(
        ranges[1].min,
        sign === 1 ? ranges[0].min - intercept : intercept - ranges[0].max,
      );
      const high: number = Math.min(
        ranges[1].max,
        sign === 1 ? ranges[0].max - intercept : intercept - ranges[0].min,
      );
      if (low > high) continue;
      const y: number = Math.max(
        low,
        Math.min(high, (sign * (anchorX - intercept) + anchorY) / 2),
      );
      points.push({ x: sign * y + intercept, y });
    }
    return points;
  };
}
