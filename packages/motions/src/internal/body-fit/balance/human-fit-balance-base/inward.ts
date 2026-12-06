import type { IInwardOutlineItem } from "./IInwardOutlineItem";
import type { IInwardMiddle } from "./IInwardMiddle";
import type { IInwardResult } from "./IInwardResult";
import type { IInwardA } from "./IInwardA";
import type { IInwardB } from "./IInwardB";
import type { IInwardN } from "./IInwardN";

/**
 * The unit inward normal of a convex polygon's edge from corner `k` to the
 * next; the monotone chain leaves no edge of zero length.
 */
export function inward(
  outline: readonly IInwardOutlineItem[],
  k: number,
  middle: IInwardMiddle,
): IInwardResult {
  const a: IInwardA = outline[k]!;
  const b: IInwardB = outline[(k + 1) % outline.length]!;
  const dx: number = b.x - a.x;
  const dz: number = b.z - a.z;
  const length: number = Math.hypot(dx, dz);
  const n: IInwardN = { x: -dz / length, z: dx / length };

  // The normal that points toward the outline's centroid, which a convex
  // outline holds inside, whichever way the corners run.
  return n.x * (middle.x - a.x) + n.z * (middle.z - a.z) >= 0
    ? n
    : { x: -n.x, z: -n.z };
}
