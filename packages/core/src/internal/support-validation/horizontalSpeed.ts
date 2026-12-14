import type { ITimedPosition } from "./ITimedPosition";

/**
 * Divide XZ displacement magnitude by the two samples' elapsed seconds.
 *
 * This measures horizontal skating without treating vertical motion as a slide.
 *
 * Strictly increasing sample times are required; this helper does not guard
 * zero dt.
 *
 * Output is model/world units per second.
 *
 * One hypot and fixed subtraction/division take constant work.
 *
 * Adjacent contact samples share stored FK points rather than resolving again.
 *
 * Only a speed scalar returns; sample rows are not retained.
 */
export function horizontalSpeed(
  previous: ITimedPosition,
  current: ITimedPosition,
): number {
  const dx: number = current.position.x - previous.position.x;
  const dz: number = current.position.z - previous.position.z;
  return Math.hypot(dx, dz) / (current.time - previous.time);
}
