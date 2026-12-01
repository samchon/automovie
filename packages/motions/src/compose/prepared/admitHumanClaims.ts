import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionSlot,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse a claim on a slot an earlier part holds at the same time.
 */
export function admitHumanClaims(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  earlier: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  const held: readonly IAutoMovieMotionSlot.IClaim[] = earlier.flatMap(
    (
      before: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionSlot.IClaim[] => before.claims,
  );
  part.claims.forEach((claim: IAutoMovieMotionSlot.IClaim, j: number): void => {
    const clash: IAutoMovieMotionSlot.IClaim | undefined = held.find(
      (other: IAutoMovieMotionSlot.IClaim): boolean =>
        other.entity === claim.entity &&
        other.site === claim.site &&
        Math.max(other.from, claim.from) < Math.min(other.to, claim.to),
    );
    if (clash !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: `${name}.claims[${j}]`,
        value: `${claim.entity}.${claim.site}`,
        reason: `two parts of the motion claim ${claim.entity}'s ${claim.site} from ${Math.max(clash.from, claim.from)} s to ${Math.min(clash.to, claim.to)} s`,
        fix: "claim the slot in one part, or at times that do not overlap",
      });
  });
}
