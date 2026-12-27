import type { IRegionContactTopology } from "./IRegionContactTopology";

/**
 * Mark the triangles of every connected surface that bounds a volume.
 *
 * A surface does so when each of its edges runs as often one way as the other. Only then is
 * the winding number a whole number on either side of each of its faces.
 *
 * @reference [libigl](https://github.com/libigl/libigl/blob/main/include/igl/copyleft/cgal/propagate_winding_numbers.h):
 * the condition on directed edges, not its code
 * @returns One for each triangle of such a surface, else zero.
 */
export function markClosedContactFaces(
  { indices, representatives, offsets, corners }: Pick<
    IRegionContactTopology, "indices" | "representatives" | "offsets" | "corners"
  >,
): Uint8Array {
  const count: number = indices.length / 3;
  const closed: Uint8Array = new Uint8Array(count);
  const seen: Uint8Array = new Uint8Array(count);
  const visited: Uint8Array = new Uint8Array(representatives.length);
  const balance: Int32Array = new Int32Array(representatives.length);
  function rowOf(corner: number, step: number): number {
    const slot: number = corner % 3;
    return representatives[indices[corner - slot + (slot + step) % 3]!]!;
  }
  for (let first: number = 0; first < count; ++first) {
    if (seen[first] === 1) continue;
    seen[first] = 1;
    const faces: number[] = [first];
    let whole: boolean = true;
    for (let at: number = 0; at < faces.length; ++at)
      for (let k: number = 0; k < 3; ++k) {
        const row: number = rowOf(3 * faces[at]! + k, 0);
        if (visited[row] === 1) continue;
        visited[row] = 1;
        for (let i: number = offsets[row]!; i < offsets[row + 1]!; ++i) {
          const corner: number = corners[i]!;
          const face: number = Math.floor(corner / 3);
          if (seen[face] === 0) {
            seen[face] = 1;
            faces.push(face);
          }
          balance[rowOf(corner, 1)]! += 1;
          balance[rowOf(corner, 2)]! -= 1;
        }
        for (let i: number = offsets[row]!; i < offsets[row + 1]!; ++i)
          for (let step: number = 1; step <= 2; ++step) {
            const next: number = rowOf(corners[i]!, step);
            whole &&= balance[next] === 0;
            balance[next] = 0;
          }
      }
    if (whole) for (const face of faces) closed[face] = 1;
  }
  return closed;
}
