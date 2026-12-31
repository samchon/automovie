import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IPlacedCore } from "../model-runtime/IPlacedCore";

/** Distance in metres to the farthest vertex of a placed core plus its rounding radius. */
export function farthestCoreDistance(
  { core: { vertices, radius }, place }: IPlacedCore,
  point: IAutoMovieVector3,
): number {
  const dx: number = point.x - place[0]!;
  const dy: number = point.y - place[1]!;
  const dz: number = point.z - place[2]!;
  // Conjugate unit quaternion (-qx, -qy, -qz, qw) maps world offset into solid local frame.
  const qx: number = -place[3]!;
  const qy: number = -place[4]!;
  const qz: number = -place[5]!;
  const qw: number = place[6]!;
  const tx: number = 2 * (qy * dz - qz * dy);
  const ty: number = 2 * (qz * dx - qx * dz);
  const tz: number = 2 * (qx * dy - qy * dx);
  const lx: number = dx + qw * tx + (qy * tz - qz * ty);
  const ly: number = dy + qw * ty + (qz * tx - qx * tz);
  const lz: number = dz + qw * tz + (qx * ty - qy * tx);
  let most: number = 0;
  for (let at: number = 0; at < vertices.length; at += 3) {
    const dist: number = hypotBinary64(
      vertices[at]! - lx,
      vertices[at + 1]! - ly,
      vertices[at + 2]! - lz,
    );
    if (dist > most) most = dist;
  }
  return most + radius;
}
