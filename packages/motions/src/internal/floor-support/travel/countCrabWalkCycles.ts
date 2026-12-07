import { CRAB_WALK_STRIDE } from "./CRAB_WALK_STRIDE";

export function countCrabWalkCycles(distance: number, stature: number): number {
  return Math.max(
    1,
    Math.ceil(distance / (CRAB_WALK_STRIDE * stature) - 1e-12),
  );
}
