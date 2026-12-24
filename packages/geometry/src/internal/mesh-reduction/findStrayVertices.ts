import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";

/** Number of heads of the lists of vertices that share a cell. */
const BUCKETS: number = 1 << 16;

/**
 * List the vertices of a mesh that no face of another one comes near.
 *
 * @param positions Coordinate triples of the vertices of both.
 * @param faces Vertex triples of the other mesh.
 * @param kept Vertices of the other mesh, one flag each. They lie on it.
 * @param error Largest distance that is near, in the unit of the positions.
 */
export function findStrayVertices(
  positions: ArrayLike<number>,
  faces: readonly number[],
  kept: Uint8Array,
  error: number,
): number[] {
  const count: number = kept.length;
  let edge: number = 0;
  for (let i: number = 0; i < faces.length; i += 3) {
    const [a, b]: [number, number] = [3 * faces[i]!, 3 * faces[i + 1]!];
    edge += Math.hypot(positions[a]! - positions[b]!, positions[a + 1]! - positions[b + 1]!, positions[a + 2]! - positions[b + 2]!);
  }
  // Cells as wide as an average face, so that a face reads few of them.
  const cell: number = Math.max(3 * edge / faces.length, error);
  const bucket = (x: number, y: number, z: number): number =>
    (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (BUCKETS - 1);
  const heads: Int32Array = new Int32Array(BUCKETS).fill(-1);
  const nexts: Int32Array = new Int32Array(count);
  const met: Uint8Array = kept.slice();
  for (let v: number = 0; v < count; ++v) {
    if (met[v]) continue;
    const at: number = bucket(Math.floor(positions[3 * v]! / cell), Math.floor(positions[3 * v + 1]! / cell), Math.floor(positions[3 * v + 2]! / cell));
    nexts[v] = heads[at]!;
    heads[at] = v;
  }
  const weights: Float64Array = new Float64Array(3);
  const cells: Int32Array = new Int32Array(6);
  for (let i: number = 0; i < faces.length; i += 3) {
    const [a, b, c]: [number, number, number] = [3 * faces[i]!, 3 * faces[i + 1]!, 3 * faces[i + 2]!];
    for (let axis: number = 0; axis < 3; ++axis) {
      const [p, q, r]: [number, number, number] = [positions[a + axis]!, positions[b + axis]!, positions[c + axis]!];
      cells[axis] = Math.floor((Math.min(p, q, r) - error) / cell);
      cells[axis + 3] = Math.floor((Math.max(p, q, r) + error) / cell);
    }
    for (let x: number = cells[0]!; x <= cells[3]!; ++x)
      for (let y: number = cells[1]!; y <= cells[4]!; ++y)
        for (let z: number = cells[2]!; z <= cells[5]!; ++z)
          for (let v: number = heads[bucket(x, y, z)]!; v >= 0; v = nexts[v]!)
            if (!met[v] && closestPointOnTriangle(
              positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!,
              positions[a]!, positions[a + 1]!, positions[a + 2]!, positions[b]!, positions[b + 1]!, positions[b + 2]!,
              positions[c]!, positions[c + 1]!, positions[c + 2]!, weights) <= error * error) met[v] = 1;
  }
  return Array.from(met.keys()).filter((v) => !met[v]);
}
