import type { IAutoMovieVector3 } from "@automovie/interface";

import { distance, normalize, subtract } from "../vectors/vector3";
import type { ISheetForm } from "./ISheetForm";
import type { ISheetNet } from "./ISheetNet";
import { flatOf } from "./flatOf";

/**
 * Clip a line in the plane of a piece to the part that runs within `room` metres of its triangles,
 * or answer `null` when it passes them by.
 *
 * The piece is convex, so the part is one line.
 */
export function clipToSheetCells(
  { points, cells }: Pick<ISheetNet, "points" | "cells">,
  piece: number,
  form: ISheetForm,
  [from, to]: readonly [IAutoMovieVector3, IAutoMovieVector3],
  room: number,
): readonly [IAutoMovieVector3, IAutoMovieVector3] | null {
  const way: IAutoMovieVector3 = normalize(subtract(to, from));
  const long: number = distance(from, to);
  let start: number = Infinity;
  let end: number = -Infinity;
  for (const cell of cells) {
    if (cell.piece !== piece) continue;
    const [a, b, c]: readonly IAutoMovieVector3[] = cell.corners.map(
      (corner: number): IAutoMovieVector3 => flatOf(form, points[corner]!),
    );
    let low: number = 0;
    let high: number = long;
    for (const [p, q, inner] of [
      [a!, b!, c!],
      [b!, c!, a!],
      [c!, a!, b!],
    ] as const) {
      const side: IAutoMovieVector3 = normalize(subtract(q, p));
      const height = ({ x, z }: IAutoMovieVector3): number =>
        side.x * (z - p.z) - side.z * (x - p.x);
      const inward: number = Math.sign(height(inner));
      const depth: number = inward * height(from) + room;
      const rise: number = inward * (side.x * way.z - side.z * way.x);
      if (rise > 0) low = Math.max(low, -depth / rise);
      else if (rise < 0) high = Math.min(high, -depth / rise);
      else if (depth < 0) high = -Infinity;
    }
    if (low > high) continue;
    start = Math.min(start, low);
    end = Math.max(end, high);
  }
  const at = (along: number): IAutoMovieVector3 => ({
    x: from.x + way.x * along,
    y: 0,
    z: from.z + way.z * along,
  });
  return start > end ? null : [at(start), at(end)];
}
