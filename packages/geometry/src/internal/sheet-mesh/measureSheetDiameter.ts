import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import type { ILaidSheetSurface } from "./ILaidSheetSurface";

/** Enclose the longest final rest edge, deciding equality with the requested limit exactly. */
export function measureSheetDiameter(
  { points, pieces }: ILaidSheetSurface,
  limit: number,
): number {
  let longest: number = 0;
  for (const { triangles } of pieces) {
    if (triangles.length === 0) return Infinity;
    for (let i: number = 0; i < triangles.length; i += 3) {
      const a = points[triangles[i]!]!;
      const b = points[triangles[i + 1]!]!;
      const c = points[triangles[i + 2]!]!;
      edge(a, b);
      edge(b, c);
      edge(c, a);
    }
  }
  return longest;

  function edge(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
    const length: number = hypotBinary64(a.x - b.x, a.y - b.y, a.z - b.z);
    // Subtraction or the length can overflow even with representable endpoints.
    if (length === Infinity || length === 0) {
      longest = Infinity;
      return;
    }
    // Along each term of the scaled norm, subtraction enters twice, then a
    // square, two sums and a root round. Eight epsilons cover those roundings
    // and the enclosure itself. The absolute term covers subnormal lengths.
    const error: number = 8 * (Number.EPSILON * length + Number.MIN_VALUE);
    const upper: number = length + error;
    if (upper <= longest) return;
    if (upper > limit && length - error <= limit) {
      const [ax, ay, az, bx, by, bz, radius] = finiteBinary64Grid([
        a.x, a.y, a.z, b.x, b.y, b.z, limit,
      ]);
      const x: bigint = ax! - bx!;
      const y: bigint = ay! - by!;
      const z: bigint = az! - bz!;
      if (x * x + y * y + z * z <= radius! * radius!) {
        longest = Math.max(longest, limit);
        return;
      }
    }
    longest = upper;
  }
}
