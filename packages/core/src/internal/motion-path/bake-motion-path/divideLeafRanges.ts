import type { ILeafRange } from "./ILeafRange";
import type { IPreparedCubic as IBakeMotionPathPreparedCubic } from "./IPreparedCubic";
import { leafRangeWithin } from "./leafRangeWithin";

/**
 * A segment's leaves over a range of its `u`: halved until each half's cubic
 * is within the refinement at the range's quarters, and once more, where an
 * error of fourth order has fallen well below it between them too.
 */
export function divideLeafRanges(
  cubic: IBakeMotionPathPreparedCubic,
  segment: number,
  low: number,
  high: number,
): ILeafRange[] {
  const middle: number = (low + high) / 2;
  const before: number = cubic.length(low, middle);
  const after: number = cubic.length(middle, high);
  if (leafRangeWithin(cubic, low, high, before + after))
    return cubic.straight
      ? [{ segment, low, high, length: before + after }]
      : [
          { segment, low, high: middle, length: before },
          { segment, low: middle, high, length: after },
        ];
  return [
    ...divideLeafRanges(cubic, segment, low, middle),
    ...divideLeafRanges(cubic, segment, middle, high),
  ];
}
