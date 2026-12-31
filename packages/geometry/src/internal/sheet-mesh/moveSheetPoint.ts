import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross, distance, length, subtract } from "../vectors/vector3";
import type { ISheetNet } from "./ISheetNet";
import { listRimNeighbours } from "./listRimNeighbours";
import { listSheetNeighbours } from "./listSheetNeighbours";
import { measureCellHeight } from "./measureCellHeight";

/**
 * Move a point of a sheet in its plane, or leave it and answer false.
 *
 * A move takes at most a quarter of the least height of the triangles at the point. The height of a
 * triangle over a side changes by no more than its corner moves, so each keeps three quarters of it
 * and its winding. On a rim of its piece a point moves along the straight rim alone, and a corner of
 * the rim stays. So the outline and the area of the piece stay as they are.
 *
 * @param target New place, in the plane of the piece.
 * @param longest Metres beyond which no edge may grow. One that is longer already does not grow.
 * @param rounding Metres by which rounding can put a place beside a straight rim.
 */
export function moveSheetPoint(
  net: ISheetNet,
  point: number,
  target: IAutoMovieVector3,
  longest: number,
  rounding: number,
): boolean {
  const { points }: ISheetNet = net;
  const place: IAutoMovieVector3 = points[point]!;
  const way: number = distance(place, target);
  if (
    net
      .around(point)
      .some((cell: number): boolean => 4 * way > measureCellHeight(net, cell, point))
  )
    return false;
  if (
    listSheetNeighbours(net, point).some(
      (other: number): boolean =>
        distance(points[other]!, target) >
        Math.max(longest, distance(points[other]!, place)),
    )
  )
    return false;
  const rim: readonly number[] = listRimNeighbours(net, point);
  if (rim.length > 0) {
    if (rim.length !== 2) return false;
    const start: IAutoMovieVector3 = points[rim[0]!]!;
    const side: IAutoMovieVector3 = subtract(points[rim[1]!]!, start);
    const off = (one: IAutoMovieVector3): number =>
      length(cross(side, subtract(one, start))) / length(side);
    if (off(place) > rounding || off(target) > rounding) return false;
  }
  points[point] = target;
  return true;
}
