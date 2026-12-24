import type { IAutoMovieVector2 } from "@automovie/interface";

import { exactPlanarSide } from "../planar-outline/exactPlanarSide";

/**
 * Whether a place of a ring looks into the region towards a point, by exact
 * signs. The region lies on the left of its ring.
 *
 * A corner that already carries a bridge or a touching hole stands in the ring
 * more than once. Each of its places looks into its own part of the region.
 */
export function cornerFaces(
  points: readonly IAutoMovieVector2[],
  ring: readonly number[],
  at: number,
  target: IAutoMovieVector2,
): boolean {
  const before: IAutoMovieVector2 =
    points[ring[(at + ring.length - 1) % ring.length]!]!;
  const corner: IAutoMovieVector2 = points[ring[at]!]!;
  const after: IAutoMovieVector2 = points[ring[(at + 1) % ring.length]!]!;
  const arriving: boolean = exactPlanarSide(before, corner, target) > 0;
  const leaving: boolean = exactPlanarSide(corner, after, target) > 0;
  // Left of both edges at a convex corner, of either at another.
  return exactPlanarSide(before, corner, after) > 0
    ? arriving && leaving
    : arriving || leaving;
}
