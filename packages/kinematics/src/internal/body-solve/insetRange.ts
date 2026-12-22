import type { IAutoMovieAngleRange, IAutoMovieJointConstraint } from "@automovie/interface";

import { RANGE_INSET } from "./RANGE_INSET";

/** Draw each range of a joint in by the inset, a narrow one by no more than a quarter of its width. */
export function insetRange(constraint: IAutoMovieJointConstraint): IAutoMovieJointConstraint {
  const { flexion, abduction, twist, swingTwist } = constraint;
  return { ...constraint, flexion: inset(flexion), abduction: inset(abduction), twist: inset(twist),
    ...swingTwist ? { swingTwist: { twist: inset(swingTwist.twist),
      ...swingTwist.reach === undefined ? {} : { reach: swingTwist.reach - RANGE_INSET } } } : {} };
}

function inset<Range extends IAutoMovieAngleRange | null>(range: Range): Range {
  if (!range) return range;
  const by: number = Math.min(RANGE_INSET, (range.max - range.min) / 4);
  return { ...range, min: range.min + by, max: range.max - by };
}
