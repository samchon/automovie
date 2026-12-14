import type { IWelded } from "./IWelded";

/*
 * Order two welded points by grid x, then y, then z.
 */
export function compareWeldedPoints(left: IWelded, right: IWelded): number {
  return left.x - right.x || left.y - right.y || left.z - right.z;
}
