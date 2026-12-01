import type { IAutoMovieVector3 } from "@automovie/interface";

import { clampUnitInterval } from "./clampUnitInterval";
import { overflowsBinary64 } from "./overflowsBinary64";

/*
 * Distance in metres from a point to a closed segment in one coordinate frame.
 * Coincident endpoints give point distance without collapsing tiny nonzero
 * spans. Godot's Geometry3D::get_closest_point_to_segment uses the same
 * bounded projection. The segment solver's scaling, strict tie and world
 * witness rounding remain in effect for the pair's sphere test.
 */
export function pointSegmentDistance(
  point: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const along: number = parameter(point, a, b);
  const distance: number = Math.hypot(
    a.x + (b.x - a.x) * along - point.x,
    a.y + (b.y - a.y) * along - point.y,
    a.z + (b.z - a.z) * along - point.z,
  );
  if (overflowsBinary64(distance))
    throw new Error("Segment proximity cannot represent its witness distance.");
  return distance;
}

/*
 * The square of the same distance, without its square root.
 */
export function pointSegmentDistanceSquared(
  point: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const along: number = parameter(point, a, b);
  const x: number = a.x + (b.x - a.x) * along - point.x;
  const y: number = a.y + (b.y - a.y) * along - point.y;
  const z: number = a.z + (b.z - a.z) * along - point.z;
  return x * x + y * y + z * z;
}

/*
 * The closest point's parameter along the segment, the start's 0 on a tie.
 */
function parameter(
  point: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const ax: number = a.x;
  const ay: number = a.y;
  const az: number = a.z;
  const px: number = point.x;
  const py: number = point.y;
  const pz: number = point.z;
  const dx: number = b.x - ax;
  const dy: number = b.y - ay;
  const dz: number = b.z - az;
  const rx: number = ax - px;
  const ry: number = ay - py;
  const rz: number = az - pz;
  if (
    overflowsBinary64(dx) ||
    overflowsBinary64(dy) ||
    overflowsBinary64(dz) ||
    overflowsBinary64(rx) ||
    overflowsBinary64(ry) ||
    overflowsBinary64(rz)
  )
    throw new Error("Segment proximity coordinates or differences overflow.");
  const scale: number = Math.max(
    Math.abs(dx),
    Math.abs(dy),
    Math.abs(dz),
    Math.abs(rx),
    Math.abs(ry),
    Math.abs(rz),
  );
  if (scale === 0) return 0;
  const ux: number = dx / scale;
  const uy: number = dy / scale;
  const uz: number = dz / scale;
  const x: number = rx / scale;
  const y: number = ry / scale;
  const z: number = rz / scale;
  const length: number = ux * ux + uy * uy + uz * uz;
  if (length === 0 && Math.hypot(dx, dy, dz) > 0)
    throw new Error(
      "Segment proximity cannot represent a nonzero scaled span.",
    );
  let along: number = 0;
  if (length > 0) {
    const projected: number = clampUnitInterval(
      -(ux * x + uy * y + uz * z) / length,
    );
    if (
      Math.hypot(x + ux * projected, y + uy * projected, z + uz * projected) <
      Math.hypot(x, y, z)
    )
      along = projected;
  }
  return along;
}
