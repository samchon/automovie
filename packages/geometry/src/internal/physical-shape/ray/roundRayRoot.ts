import type { ISeparationGap } from "../../shape-separation/ISeparationGap";
import { roundSeparationGrid } from "../../shape-separation/roundSeparationGrid";

/** Round a crossing or one of its coordinates after all cancellation. */
export function roundRayRoot(value: ISeparationGap): number {
  // Orient a cancelling difference as a positive root less a positive
  // radius so the guard precision includes the lost leading bits.
  const bounds = { near: 0, far: 0, distance: 0 };
  const reverse: boolean = value.interior === true && value.radius < 0n;
  roundSeparationGrid(reverse
    ? { ...value, grid: [], interior: false, radius: -value.radius }
    : { ...value, grid: [] }, bounds, Infinity);
  return bounds.distance === 0 ? 0 : reverse ? -bounds.distance : bounds.distance;
}
