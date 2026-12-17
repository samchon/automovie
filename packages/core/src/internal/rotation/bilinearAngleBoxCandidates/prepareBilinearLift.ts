import type { IAutoMovieAngleRange } from "@automovie/interface";

import { prepareNearestAngleAlias } from "../rotationOperations/prepareNearestAngleAlias";
import type { IBilinearLift } from "./IBilinearLift";
import { narrowBilinearRange } from "./narrowBilinearRange";

/**
 * Prepare one axis, then one clipped reference coordinate on it, for the
 * aliases nearest that coordinate.
 */
export function prepareBilinearLift(
  range: IAutoMovieAngleRange,
): (
  anchor: number,
) => IBilinearLift {
  const tight: boolean = narrowBilinearRange(range);
  const bounded: boolean =
    Math.abs(range.min) <= Number.MAX_SAFE_INTEGER &&
    Math.abs(range.max) <= Number.MAX_SAFE_INTEGER;
  const nearest: (angle: number) => number =
    prepareNearestAngleAlias(range);
  return (anchor: number): IBilinearLift =>
    (angle: number): number | null | undefined => {
      // A box at most 179 degrees wide contains only aliases within 179
      // degrees of the anchor. On these bounded numbers every rounded
      // intermediate is within 2^-39 degrees of its exact value, so any other
      // turn remains more than 179 degrees away. If the nearest turn misses,
      // the nearest alias cannot put a different turn inside. Retain the
      // exact original round, multiply and add, including its zero signs.
      if (tight && Math.abs(angle) <= 1024) {
        const shifted: number =
          angle + 360 * Math.round((anchor - angle) / 360);
        return shifted >= range.min && shifted <= range.max ? shifted : null;
      }
      const turn: number = Math.round((anchor - angle) / 360);
      const shifted: number = angle + 360 * turn;
      // For an angle inside these bounded intervals, all three index numerators
      // have magnitude at most 2*MAX_SAFE_INTEGER. Division by 360 keeps ceil,
      // floor and round strictly inside the safe-integer range. Their admission
      // cannot refuse; retain the original turn/add/nearestAlias arithmetic.
      if (
        bounded &&
        (Object.is(angle, anchor) ||
          (angle >= range.min && angle <= range.max))
      ) {
        // A zero turn keeps this admitted angle inside, including either zero
        // sign produced by the original multiplication and addition above.
        if (turn === 0) return shifted;
      } else if (
        !(Math.floor((range.max - angle) / 360) <= Number.MAX_SAFE_INTEGER)
      )
        return undefined;
      const value: number = nearest(shifted);
      return value >= range.min && value <= range.max ? value : null;
    };
}
