import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, distance, equals, subtract } from "../vectors/vector3";

// trimesh b185452cfbb1 trimesh/path/traversal.py:250-307,353-410,
// tests/test_path_sample.py:4-17,57-73. Equal distances on the original
// polyline need not give equal chord lengths across a corner.
export function sampleRun(
  path: readonly IAutoMovieVector3[], segments: number, length?: number,
): IAutoMovieVector3[] {
  const cumulative: number[] = [0];
  for (let i: number = 1; i < path.length; ++i)
    cumulative.push(cumulative[i - 1]! + distance(path[i - 1]!, path[i]!));
  const total: number = cumulative[cumulative.length - 1]!;
  const run: number = length ?? total;
  // Cumulative polyline path length can overflow binary64 to Infinity.
  if (run / segments <= 0 || run > total || total === Infinity)
    throw new RangeError("Choose a positive run within one circuit of the cut");
  const points: IAutoMovieVector3[] = [path[0]!];
  let end: number = 1;
  let previous: number = 0;
  for (let i: number = 1; i <= segments; ++i) {
    const at: number = run * (i / segments);
    if (at <= previous) throw new RangeError("The wrapping station distances collapse");
    while (cumulative[end]! < at) ++end;
    const start: number = cumulative[end - 1]!;
    const p: IAutoMovieVector3 = path[end - 1]!;
    const q: IAutoMovieVector3 = path[end]!;
    const next: IAutoMovieVector3 = at === cumulative[end] ? q
      : addScaled(p, subtract(q, p), (at - start) / (cumulative[end]! - start));
    if (equals(points[i - 1]!, next)) throw new RangeError("The wrapping chord has coincident ends");
    points.push(next);
    previous = at;
  }
  return points;
}
