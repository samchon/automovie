import type { IAutoMovieEnvironmentLevel, IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";

import { atan2Binary64, cosBinary64, hypotBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { roundSegments } from "../model-form/roundSegments";

/** Sample both sides of a three-point arc from one centre. Keep the given points exact. */
export function planEdgePoints(edge: IAutoMovieEnvironmentLevel.IEdge): {
  points: IAutoMovieEnvironmentPlanPoint[];
  centre?: IAutoMovieEnvironmentPlanPoint;
} {
  const { from, to } = edge;
  if (edge.type === "line") return { points: [from, to] };
  const { through } = edge;
  const u = through.x - from.x;
  const v = through.z - from.z;
  const s = to.x - from.x;
  const t = to.z - from.z;
  const det = 2 * (u * t - v * s);
  if (!det) throw new RangeError("A circular wall needs three noncollinear points");
  const a = u * u + v * v;
  const b = s * s + t * t;
  const x = (a * t - b * v) / det;
  const z = (b * u - a * s) / det;
  const radius = hypotBinary64(x, z);
  const result = [from];
  let start = atan2Binary64(-z, -x);
  for (const end of [through, to]) {
    const angle = atan2Binary64(end.z - from.z - z, end.x - from.x - x);
    let turn = angle - start;
    if (turn * det < 0) turn += Math.sign(det) * 2 * Math.PI;
    const count = roundSegments(radius, Math.abs(turn) * 180 / Math.PI);
    for (let i = 1; i < count; ++i) {
      const at = start + turn * i / count;
      result.push({ x: from.x + (x + radius * cosBinary64(at)), z: from.z + (z + radius * sinBinary64(at)) });
    }
    result.push(end);
    start = angle;
  }
  return { points: result, centre: { x: from.x + x, z: from.z + z } };
}
