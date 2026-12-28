import type { IRegionContactFaceEvidence } from "./IRegionContactFaceEvidence";
import type { IRegionContactTopology } from "./IRegionContactTopology";

/**
 * Inspect one directed face using the same welded corner fans as the contact
 * pockets. An adjacent face is a fold witness only if the two opposite
 * vertices lie on the same side of the same edge in one plane. A steep
 * dihedral angle alone is inconclusive. No adjacent face becomes a crossing.
 */
export function inspectRegionContactFace(
  topology: IRegionContactTopology,
  positions: ArrayLike<number>,
  triangle: number,
  edgeCache?: Map<number, Int32Array>,
): IRegionContactFaceEvidence {
  const { indices, representatives, offsets, corners } = topology;
  if (
    !Number.isSafeInteger(triangle) ||
    triangle < 0 ||
    triangle >= indices.length / 3
  )
    throw new Error("Missing contact triangle.");
  let edgeInfo: Int32Array | undefined = edgeCache?.get(triangle);
  if (edgeInfo === undefined) {
    // Packed as 3 pairs of `[neighbours, opposite]` where `neighbours = -1` marks a collapsed edge.
    edgeInfo = new Int32Array(6);
    for (let edge: number = 0; edge < 3; ++edge) {
      const start: number = indices[3 * triangle + edge]!;
      const end: number = indices[3 * triangle + (edge + 1) % 3]!;
      const a: number = representatives[start]!;
      const b: number = representatives[end]!;
      if (a === b) {
        edgeInfo[2 * edge] = -1;
        edgeInfo[2 * edge + 1] = -1;
        continue;
      }
      let neighbours: number = 0;
      let opposite: number = -1;
      for (let i: number = offsets[a]!; i < offsets[a + 1]!; ++i) {
        const corner: number = corners[i]!;
        const face: number = Math.floor(corner / 3);
        if (face === triangle) continue;
        const next: number = indices[3 * face + (corner + 1) % 3]!;
        const previous: number = indices[3 * face + (corner + 2) % 3]!;
        if (representatives[previous] === b) {
          ++neighbours;
          opposite = next;
        }
        if (representatives[next] === b) ++neighbours;
      }
      edgeInfo[2 * edge] = neighbours;
      edgeInfo[2 * edge + 1] = opposite;
    }
    edgeCache?.set(triangle, edgeInfo);
  }
  let openEdges: number = 0;
  let invalidEdges: number = 0;
  let folds: number = 0;
  let collapsed: boolean = false;
  for (let edge: number = 0; edge < 3; ++edge) {
    const neighbours: number = edgeInfo[2 * edge]!;
    const opposite: number = edgeInfo[2 * edge + 1]!;
    if (neighbours < 0) {
      collapsed = true;
      ++invalidEdges;
      continue;
    }
    if (neighbours === 0) ++openEdges;
    else if (neighbours > 1 || opposite === -1) ++invalidEdges;
    const start: number = indices[3 * triangle + edge]!;
    const end: number = indices[3 * triangle + (edge + 1) % 3]!;
    const third: number = indices[3 * triangle + (edge + 2) % 3]!;
    const x: number = positions[3 * start]!;
    const y: number = positions[3 * start + 1]!;
    const z: number = positions[3 * start + 2]!;
    const ux: number = positions[3 * end]! - x;
    const uy: number = positions[3 * end + 1]! - y;
    const uz: number = positions[3 * end + 2]! - z;
    const vx: number = positions[3 * third]! - x;
    const vy: number = positions[3 * third + 1]! - y;
    const vz: number = positions[3 * third + 2]! - z;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    if (nx === 0 && ny === 0 && nz === 0) collapsed = true;
    if (neighbours !== 1 || opposite < 0) continue;
    const wx: number = positions[3 * opposite]! - x;
    const wy: number = positions[3 * opposite + 1]! - y;
    const wz: number = positions[3 * opposite + 2]! - z;
    if (nx * wx + ny * wy + nz * wz === 0 &&
        nx * (uy * wz -
          uz * wy) + ny * (uz * wx -
          ux * wz) + nz * (ux * wy -
          uy * wx) > 0)
      ++folds;
  }
  return { openEdges, invalidEdges, folds, collapsed };
}
