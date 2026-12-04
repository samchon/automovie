import type { IConstraint } from "./IConstraint";

/**
 * The share of a stance's load a hoof bears, clamped to 0 to 1; one when the
 * constraint states none.
 */
export function loaded(constraint: IConstraint): number {
  return Math.min(1, Math.max(0, constraint.load ?? 1));
}
