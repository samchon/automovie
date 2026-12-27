import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Points at equal ways along a run. Across a corner their chords are shorter than the way.
 *
 * @reference [trimesh](https://github.com/mikedh/trimesh): a path sampled by its length
 */
export function sampleRun(
  path: readonly IAutoMovieVector3[], segments: number, length?: number,
): IAutoMovieVector3[] {
  const pathCount: number = path.length;
  const cumulative: Float64Array = new Float64Array(pathCount);
  for (let i: number = 1; i < pathCount; ++i) {
    const a: IAutoMovieVector3 = path[i - 1]!;
    const b: IAutoMovieVector3 = path[i]!;
    const dx: number = b.x - a.x;
    const dy: number = b.y - a.y;
    const dz: number = b.z - a.z;
    const ax: number = dx < 0 ? -dx : dx;
    const ay: number = dy < 0 ? -dy : dy;
    const az: number = dz < 0 ? -dz : dz;
    const max: number = ax > ay ? (ax > az ? ax : az) : ay > az ? ay : az;
    const step: number =
      max === 0
        ? 0
        : max > 1e-150 && max < 1e150
          ? Math.sqrt(dx * dx + dy * dy + dz * dz)
          : hypotBinary64(dx, dy, dz);
    cumulative[i] = cumulative[i - 1]! + step;
  }
  const total: number = cumulative[pathCount - 1]!;
  const run: number = length ?? total;
  // Cumulative polyline path length can overflow binary64 to Infinity.
  if (run / segments <= 0 || run > total || total === Infinity)
    throw new RangeError("Choose a positive run within one circuit of the cut");
  const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    segments + 1,
  );
  points[0] = path[0]!;
  let end: number = 1;
  let previous: number = 0;
  for (let i: number = 1; i <= segments; ++i) {
    const at: number = run * (i / segments);
    if (at <= previous)
      throw new RangeError("The wrapping station distances collapse");
    while (cumulative[end]! < at) ++end;
    const start: number = cumulative[end - 1]!;
    const p: IAutoMovieVector3 = path[end - 1]!;
    const q: IAutoMovieVector3 = path[end]!;
    let next: IAutoMovieVector3;
    if (at === cumulative[end]) {
      next = q;
    } else {
      const t: number = (at - start) / (cumulative[end]! - start);
      next = {
        x: p.x + (q.x - p.x) * t,
        y: p.y + (q.y - p.y) * t,
        z: p.z + (q.z - p.z) * t,
      };
    }
    const prevPt: IAutoMovieVector3 = points[i - 1]!;
    if (prevPt.x === next.x && prevPt.y === next.y && prevPt.z === next.z)
      throw new RangeError("The wrapping chord has coincident ends");
    points[i] = next;
    previous = at;
  }
  return points;
}
