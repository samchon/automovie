import type { IAutoMovieHeightRule } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { footprintDoubleArea } from "../space-footprint/footprintDoubleArea";
import { planeHeight } from "../surface-ground/planeHeight";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import type { IBedEdge } from "./IBedEdge";
import type { IBedVerge } from "./IBedVerge";
import type { IGroundBed } from "./IGroundBed";
import type { IGroundSlope } from "./IGroundSlope";
import { groundHeightRange } from "./groundHeightRange";
import { prepareBedVerge } from "./prepareBedVerge";

/** Prepare one bed with its cut and its fill. */
export function prepareGroundBed(bed: IAutoMovieHeightRule.IBed): IGroundBed {
  const { margin, height }: IAutoMovieHeightRule.IBed = bed;
  const count: number = bed.polygon.length;
  const area: number = footprintDoubleArea(bed.polygon, "z");
  const polygon: readonly IAutoMovieHeightRule.IBedCorner[] =
    area >= 0 ? bed.polygon : bed.polygon.slice().reverse();
  const edges: readonly IBedEdge[] = polygon.map(
    (from: IAutoMovieHeightRule.IBedCorner, i: number): IBedEdge => {
      const to: IAutoMovieHeightRule.IBedCorner = polygon[(i + 1) % count]!;
      const length: number = horizontalDistance(from, to);
      const tx: number = (to.x - from.x) / length;
      const tz: number = (to.z - from.z) / length;
      return { from, length, tx, tz, nx: tz, nz: -tx };
    },
  );
  const { originHeight, slopeX, slopeZ } = height;
  function plane(x: number, z: number): IGroundSlope {
    return {
      value: planeHeight(originHeight, slopeX, slopeZ, x, z),
      x: slopeX,
      z: slopeZ,
    };
  }
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  const { min: lowest, max: highest } = groundHeightRange(
    { kind: "plane", originHeight, slopeX, slopeZ }, polygon,
  );
  for (const { x, z } of polygon) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  const middleX: number = (minX + maxX) / 2;
  const middleZ: number = (minZ + maxZ) / 2;
  let radius: number = 0;
  for (const { x, z } of polygon)
    radius = Math.max(radius, hypotBinary64(x - middleX, z - middleZ));
  const cut: IBedVerge = prepareBedVerge({ margin, plane }, edges, bed.cut, 1);
  const fill: IBedVerge = prepareBedVerge({ margin, plane }, edges, bed.fill, -1);
  return {
    polygon,
    edges,
    margin,
    plane,
    reach: {
      x: middleX,
      z: middleZ,
      radius,
      lowest,
      highest,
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
    cut,
    fill,
    sample: (x: number, z: number, outer: boolean) => {
      const offsets: number[] = new Array<number>(edges.length);
      let farthest: number = -Infinity;
      let farthestIndex: number = 0;
      for (let i: number = 0; i < edges.length; ++i) {
        const edge: IBedEdge = edges[i]!;
        const h: number = (x - edge.from.x) * edge.nx + (z - edge.from.z) * edge.nz;
        offsets[i] = h;
        if (h > farthest) {
          farthest = h;
          farthestIndex = i;
        }
      }
      return {
        inside: farthest <= 0,
        cut: cut.atWithOffsets!(x, z, offsets, farthest, farthestIndex, outer),
        fill: fill.atWithOffsets!(x, z, offsets, farthest, farthestIndex, outer),
      };
    },
  };
}
