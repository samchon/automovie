import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { clipInterval } from "../built-space-slice/clipInterval";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";

// Intersect the usable section against the complete region, then coalesce
// adjacent triangle intervals. A hole may split one threshold into two.
export function walkableSection(
  pieces: IAutoMovieVector3[][], height: (x: number, z: number) => number,
): (
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
) => [IAutoMovieVector3, IAutoMovieVector3][] {
  const cells = pieces.map((ring) =>
    ring.map((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      const span = hypotBinary64(q.x - p.x, q.z - p.z);
      const a = (q.z - p.z) / span;
      const b = (p.x - q.x) / span;
      return { a, b, e: a * p.x + b * p.z, x0: p.x, z0: p.z, dx: -b, dz: a };
    }),
  );
  const eps = placeWeldDistance(pieces.flat());
  return (from, to) => {
    const length = hypotBinary64(to.x - from.x, to.z - from.z);
    const dx = length ? (to.x - from.x) / length : 0;
    const dz = length ? (to.z - from.z) / length : 0;
    const line = {
      a: dz,
      b: -dx,
      e: dz * from.x - dx * from.z,
      x0: from.x,
      z0: from.z,
      dx,
      dz,
    };
    const ranges = cells.flatMap((cell) => {
      const interval = clipInterval(line, { lo: 0, hi: length }, cell);
      return interval ? [interval] : [];
    }).sort((a, b) => a.lo - b.lo);
    const joined: { lo: number; hi: number }[] = [];
    for (const { lo, hi } of ranges) {
      const tail = joined.at(-1);
      if (tail && lo <= tail.hi + eps) tail.hi = Math.max(tail.hi, hi);
      else joined.push({ lo, hi });
    }
    const point = (s: number) => {
      const x = from.x + s * dx;
      const z = from.z + s * dz;
      return { x, y: height(x, z), z };
    };
    return joined.map(({ lo, hi }) => [point(lo), point(hi)]);
  };
}
