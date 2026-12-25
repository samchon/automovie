import type { IAutoMovieHeightRule } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IBedEdge } from "./IBedEdge";
import type { IGroundBed } from "./IGroundBed";
import type { IGroundSlope } from "./IGroundSlope";
import { prepareBedVerge } from "./prepareBedVerge";

/** Prepare one bed with its cut and its fill. */
export function prepareGroundBed(bed: IAutoMovieHeightRule.IBed): IGroundBed {
  const { margin, height }: IAutoMovieHeightRule.IBed = bed;
  const count: number = bed.polygon.length;
  const area: number = bed.polygon.reduce(
    (
      sum: number,
      from: IAutoMovieHeightRule.IBedCorner,
      i: number,
    ): number => {
      const to: IAutoMovieHeightRule.IBedCorner = bed.polygon[(i + 1) % count]!;
      return sum + from.x * to.z - from.z * to.x;
    },
    0,
  );
  const polygon: readonly IAutoMovieHeightRule.IBedCorner[] =
    area >= 0 ? bed.polygon : bed.polygon.slice().reverse();
  const edges: readonly IBedEdge[] = polygon.map(
    (from: IAutoMovieHeightRule.IBedCorner, i: number): IBedEdge => {
      const to: IAutoMovieHeightRule.IBedCorner = polygon[(i + 1) % count]!;
      const length: number = hypotBinary64(to.x - from.x, to.z - from.z);
      const tx: number = (to.x - from.x) / length;
      const tz: number = (to.z - from.z) / length;
      return { from, length, tx, tz, nx: tz, nz: -tx };
    },
  );
  function plane(x: number, z: number): IGroundSlope {
    return {
      value: height.originHeight + height.slopeX * x + height.slopeZ * z,
      x: height.slopeX,
      z: height.slopeZ,
    };
  }
  const xs: readonly number[] = polygon.map(
    ({ x }: IAutoMovieHeightRule.IBedCorner): number => x,
  );
  const zs: readonly number[] = polygon.map(
    ({ z }: IAutoMovieHeightRule.IBedCorner): number => z,
  );
  const middleX: number = (Math.min(...xs) + Math.max(...xs)) / 2;
  const middleZ: number = (Math.min(...zs) + Math.max(...zs)) / 2;
  const heights: readonly number[] = polygon.map(
    ({ x, z }: IAutoMovieHeightRule.IBedCorner): number => plane(x, z).value,
  );
  return {
    polygon,
    edges,
    margin,
    plane,
    reach: {
      x: middleX,
      z: middleZ,
      radius: Math.max(
        ...polygon.map(({ x, z }: IAutoMovieHeightRule.IBedCorner): number =>
          hypotBinary64(x - middleX, z - middleZ),
        ),
      ),
      lowest: Math.min(...heights),
      highest: Math.max(...heights),
    },
    distance: (x: number, z: number): number => {
      let inside: boolean = true;
      let least: number = Infinity;
      for (const { from, length, tx, tz, nx, nz } of edges) {
        const dx: number = x - from.x;
        const dz: number = z - from.z;
        if (dx * nx + dz * nz > 0) inside = false;
        const u: number = Math.max(0, Math.min(length, dx * tx + dz * tz));
        least = Math.min(least, hypotBinary64(dx - u * tx, dz - u * tz));
      }
      return inside ? 0 : least;
    },
    cut: prepareBedVerge({ margin, plane }, edges, bed.cut, 1),
    fill: prepareBedVerge({ margin, plane }, edges, bed.fill, -1),
  };
}
