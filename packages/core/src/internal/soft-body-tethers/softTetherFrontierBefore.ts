import type { ISoftTetherFrontierEntry } from "./ISoftTetherFrontierEntry";

/** Order the frontier by ascending path length, then particle index. */
export function softTetherFrontierBefore(
  a: ISoftTetherFrontierEntry,
  b: ISoftTetherFrontierEntry,
): boolean {
  return (
    a.distance < b.distance ||
    (a.distance === b.distance && a.particle < b.particle)
  );
}
