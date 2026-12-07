import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionSlot,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuse a claim on a slot an earlier part holds at the same time, in part
 * and claim order.
 */
export function admitHumanClaims(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  const held: IAutoMovieMotionSlot.IClaim[] = [];
  parts.forEach((part: IAutoMovieMotionHumanPreparedPart, i: number): void => {
    part.claims.forEach((claim: IAutoMovieMotionSlot.IClaim, j: number): void => {
      const clash: IAutoMovieMotionSlot.IClaim | undefined = held.find(
        (other: IAutoMovieMotionSlot.IClaim): boolean =>
          other.entity === claim.entity &&
          other.site === claim.site &&
          Math.min(other.end, claim.end) - Math.max(other.start, claim.start) >
            1e-9,
      );
      if (clash !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: `parts[${i - 1}].claims[${j}]`,
          value: `${claim.entity}.${claim.site}`,
          reason: `two parts of the act claim ${claim.entity}'s ${claim.site} from ${Math.max(clash.start, claim.start)} s to ${Math.min(clash.end, claim.end)} s`,
          fix: "claim the slot in one part, or at times that do not overlap",
        });
    });
    held.push(...part.claims);
  });
}
