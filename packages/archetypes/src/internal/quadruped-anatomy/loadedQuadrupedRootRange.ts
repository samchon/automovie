import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";

/**
 * The share of a stance's load a hoof bears, clamped to 0 to 1; one when the
 * constraint states none.
 */
export function loadedQuadrupedRootRange(
  constraint: IQuadrupedRootRangeConstraint,
): number {
  return Math.min(1, Math.max(0, constraint.load ?? 1));
}
