import type { IAutoMovieHeightRule } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IGroundWeld } from "./IGroundWeld";

/**
 * Start a set of plan points in which places within the clip distance are one.
 *
 * Points are looked up in square cells four clip distances wide, so a place and
 * the one it is welded to lie in the same or in neighbouring cells.
 *
 * @param clip Clip distance in metres, from `groundClipDistance`.
 */
export function createGroundWeld(clip: number): IGroundWeld {
  const points: IAutoMovieHeightRule.IBedCorner[] = [];
  const cells: Map<string, number[]> = new Map();
  const width: number = 4 * clip;
  return {
    points,
    index: (point: IAutoMovieHeightRule.IBedCorner): number => {
      const i: number = Math.floor(point.x / width);
      const j: number = Math.floor(point.z / width);
      for (let di: number = -1; di <= 1; ++di)
        for (let dj: number = -1; dj <= 1; ++dj)
          for (const known of cells.get(`${i + di}/${j + dj}`) ?? [])
            if (
              hypotBinary64(points[known]!.x - point.x, points[known]!.z - point.z) <=
              clip
            )
              return known;
      const index: number = points.push(point) - 1;
      const key: string = `${i}/${j}`;
      const cell: number[] | undefined = cells.get(key);
      if (cell === undefined) cells.set(key, [index]);
      else cell.push(index);
      return index;
    },
  };
}
