import type { IClipBranch } from "./IClipBranch";

/**
 * Whether one branch of a second comes before another one: by its sums, then by the earlier solution, then by
 * the first lower angle.
 *
 * It reads the two branches alone, so leaving out a third one never changes a choice between equal ones.
 */
export function isPreferred(one: IClipBranch, other: IClipBranch): boolean {
  if (isPreferred.isBetter(one, other)) return true;
  if (isPreferred.isBetter(other, one)) return false;
  return isPreferred.precedes(one, other);
}
export namespace isPreferred {
  /** Whether the first sum that differs is less. */
  export function isBetter(one: IClipBranch.IScore, other: IClipBranch.IScore): boolean {
    if (one.jumps !== other.jumps) return one.jumps < other.jumps;
    if (one.outside !== other.outside) return one.outside < other.outside;
    return one.change < other.change;
  }

  /** The order among equal sums. */
  export function precedes(one: IClipBranch, other: IClipBranch): boolean {
    if (one.solution !== other.solution) return one.solution < other.solution;
    for (let axis: number = 0; axis < one.angles.length; ++axis)
      if (one.angles[axis] !== other.angles[axis]) return one.angles[axis]! < other.angles[axis]!;
    return false;
  }
}
