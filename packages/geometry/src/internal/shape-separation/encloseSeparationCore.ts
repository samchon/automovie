/**
 * Find a slim capsule around a set of points: the one of least volume whose
 * axis runs through their centre along one of the given edges.
 *
 * @param edges Fifteen numbers per edge, with its unit direction from the
 *   fourth. Without an edge the capsule is a sphere.
 * @returns The two ends of the axis, then the radius.
 */
export function encloseSeparationCore(
  vertices: Float64Array,
  centre: Float64Array,
  edges: Float64Array,
): Float64Array {
  const best: Float64Array = new Float64Array(7);
  let least: number = Infinity;
  for (let e: number = 3; e === 3 || e < edges.length; e += 15) {
    const x: number = edges[e] ??
      0, y: number = edges[e +
      1] ??
      0, z: number = edges[e +
      2] ??
      0;
    let square: number = 0;
    for (let o: number = 0; o < vertices.length; o += 3)
      square = Math.max(square, across(o));
    // A round end covers a point beside the axis before the axis reaches it.
    let from: number = Infinity, to: number = -Infinity;
    for (let o: number = 0; o < vertices.length; o += 3) {
      const cap: number = Math.sqrt(square - across(o));
      const at: number = along(o);
      from = Math.min(from, at + cap);
      to = Math.max(to, at - cap);
    }
    if (from > to) {
      from = (from + to) / 2;
      to = from;
    }
    const radius: number = Math.sqrt(square);
    const volume: number = square * (to - from + 4 / 3 * radius);
    if (volume >= least) continue;
    least = volume;
    best.set([
      centre[0]! + from * x,
      centre[1]! + from * y,
      centre[2]! + from * z,
      centre[0]! + to * x,
      centre[1]! + to * y,
      centre[2]! + to * z,
      radius,
    ]);

    function along(o: number): number {
      return (vertices[o]! -
        centre[0]!) * x +
        (vertices[o +
        1]! -
        centre[1]!) * y +
        (vertices[o +
        2]! -
        centre[2]!) * z;
    }
    function across(o: number): number {
      const at: number = along(o);
      const u: number = vertices[o]! - centre[0]! - at * x;
      const v: number = vertices[o + 1]! - centre[1]! - at * y;
      const w: number = vertices[o + 2]! - centre[2]! - at * z;
      return u * u + v * v + w * w;
    }
  }
  return best;
}
