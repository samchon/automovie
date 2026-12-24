import type { ISeparation } from "./ISeparation";

/** Create a record for separation reads to fill. */
export function createSeparation(): ISeparation {
  return {
    distance: 0,
    normal: { x: 0, y: 0, z: 0 },
    pointA: { x: 0, y: 0, z: 0 },
    pointB: { x: 0, y: 0, z: 0 },
    only: true,
  };
}
