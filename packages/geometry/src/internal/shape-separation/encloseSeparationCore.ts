import { separationScale } from "./separationScale";

/**
 * Find a slim capsule around a set of points: the one of least volume whose
 * axis runs through their centre along one of the given edges.
 *
 * @param offsets Three coordinates per vertex relative to `centre`.
 * @param edges Fifteen numbers per edge, with its unit direction from the
 *   fourth. Without an edge the capsule is a sphere.
 * @param around Distance to the farthest vertex from the centre.
 * @returns The two ends of the axis, then the radius.
 */
export function encloseSeparationCore(
  offsets: Float64Array,
  centre: Float64Array,
  edges: Float64Array,
  around: number,
): Float64Array {
  const scale: number = separationScale(around);
  const best: Float64Array = new Float64Array(7);
  const scaled = new Float64Array(offsets.length);
  for (let i = 0; i < offsets.length; ++i) scaled[i] = offsets[i]! * scale;
  // A point's projection and squared distance serve both round ends.
  const projections = new Float64Array(2 * (offsets.length / 3));
  let least: number = Infinity;
  for (let e: number = 3; e === 3 || e < edges.length; e += 15) {
    const x: number = edges[e] ??
      0, y: number = edges[e +
      1] ??
      0, z: number = edges[e +
      2] ??
      0;
    let square: number = 0;
    for (let o = 0, p = 0; o < scaled.length; o += 3, p += 2) {
      const a = scaled[o]!, b = scaled[o + 1]!, c = scaled[o + 2]!;
      const at = a * x + b * y + c * z;
      const u = a - at * x, v = b - at * y, w = c - at * z;
      const distance = u * u + v * v + w * w;
      projections[p] = at;
      projections[p + 1] = distance;
      square = Math.max(square, distance);
    }
    // Even a zero-length axis needs a sphere of this radius. Ties keep
    // the earlier edge, so the ends cannot improve a losing sphere.
    const radius: number = Math.sqrt(square);
    if (square * (4 / 3 * radius) >= least) continue;
    // A round end covers a point beside the axis before the axis reaches it.
    let from: number = Infinity, to: number = -Infinity;
    for (let p = 0; p < projections.length; p += 2) {
      const cap: number = Math.sqrt(square - projections[p + 1]!);
      const at: number = projections[p]!;
      from = Math.min(from, at + cap);
      to = Math.max(to, at - cap);
    }
    if (from > to) {
      from = (from + to) / 2;
      to = from;
    }
    const volume: number = square * (to - from + 4 / 3 * radius);
    if (volume >= least) continue;
    least = volume;
    best.set([
      centre[0]! + from * x / scale,
      centre[1]! + from * y / scale,
      centre[2]! + from * z / scale,
      centre[0]! + to * x / scale,
      centre[1]! + to * y / scale,
      centre[2]! + to * z / scale,
      radius / scale,
    ]);
  }
  return best;
}
