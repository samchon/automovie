import type { IPhysicalHullPlanarPoint } from "./IPhysicalHullPlanarPoint";

/**
 * Order planar points by X, then Y, then original input index.
 *
 * @param a The first point.
 * @param b The second point.
 * @returns Negative, zero or positive as `a` precedes, ties or follows `b`.
 */
export function comparePhysicalHullPlanarPoints(
  a: IPhysicalHullPlanarPoint,
  b: IPhysicalHullPlanarPoint,
): number {
  return a.x - b.x || a.y - b.y || a.index - b.index;
}
