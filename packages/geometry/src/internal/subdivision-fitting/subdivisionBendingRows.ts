import type { IAutoMovieSubdivisionLevel } from "@automovie/interface";

/**
 * Build sparse frozen-metric bending rows for a quad level.
 *
 * Split every quad on diagonal 0–2. Cotangent stiffness, barycentric area
 * mass and one common energy normalization define the frozen metric. A
 * degenerate triangle or a vertex with no positive area raises an error. Each
 * returned map holds the source vertex coefficients of one row.
 */
export function subdivisionBendingRows(
  level: IAutoMovieSubdivisionLevel,
): Array<Map<number, number>> {
  const count: number = level.topology.vertexCount;
  const positions: number[] = level.positions;
  const faceVertices: number[] = level.topology.faceVertices;
  const mass: Float64Array = new Float64Array(count);
  const rows: Array<Map<number, number>> = Array.from(
    { length: count },
    (): Map<number, number> => new Map(),
  );
  function add(i: number, j: number, weight: number): void {
    const row: Map<number, number> = rows[i]!;
    const prevI: number | undefined = row.get(i);
    row.set(i, prevI === undefined ? weight : prevI + weight);
    const prevJ: number | undefined = row.get(j);
    row.set(j, prevJ === undefined ? -weight : prevJ - weight);
  }
  function addTriangle(v0: number, v1: number, v2: number): void {
    const o0: number = 3 * v0;
    const o1: number = 3 * v1;
    const o2: number = 3 * v2;
    const p0x: number = positions[o0]!;
    const p0y: number = positions[o0 + 1]!;
    const p0z: number = positions[o0 + 2]!;
    const p1x: number = positions[o1]!;
    const p1y: number = positions[o1 + 1]!;
    const p1z: number = positions[o1 + 2]!;
    const p2x: number = positions[o2]!;
    const p2y: number = positions[o2 + 1]!;
    const p2z: number = positions[o2 + 2]!;
    const ux: number = p1x - p0x;
    const uy: number = p1y - p0y;
    const uz: number = p1z - p0z;
    const vx: number = p2x - p0x;
    const vy: number = p2y - p0y;
    const vz: number = p2z - p0z;
    const cx: number = uy * vz - uz * vy;
    const cy: number = uz * vx - ux * vz;
    const cz: number = ux * vy - uy * vx;
    const ax: number = cx < 0 ? -cx : cx;
    const ay: number = cy < 0 ? -cy : cy;
    const az: number = cz < 0 ? -cz : cz;
    const maxC: number = ax > ay ? (ax > az ? ax : az) : ay > az ? ay : az;
    const area2: number =
      maxC === 0
        ? 0
        : maxC > 1e-150 && maxC < 1e150
          ? Math.sqrt(cx * cx + cy * cy + cz * cz)
          : Math.hypot(cx, cy, cz);
    if (area2 <= 0)
      throw new Error("fitting metric contains a degenerate triangle");
    const vertexArea: number = area2 / 6;
    mass[v0] = mass[v0]! + vertexArea;
    mass[v1] = mass[v1]! + vertexArea;
    mass[v2] = mass[v2]! + vertexArea;
    const cot0: number = (ux * vx + uy * vy + uz * vz) / area2 / 2;
    add(v1, v2, cot0);
    add(v2, v1, cot0);
    const l1x: number = p2x - p1x;
    const l1y: number = p2y - p1y;
    const l1z: number = p2z - p1z;
    const r1x: number = p0x - p1x;
    const r1y: number = p0y - p1y;
    const r1z: number = p0z - p1z;
    const cot1: number = (l1x * r1x + l1y * r1y + l1z * r1z) / area2 / 2;
    add(v2, v0, cot1);
    add(v0, v2, cot1);
    const l2x: number = p0x - p2x;
    const l2y: number = p0y - p2y;
    const l2z: number = p0z - p2z;
    const r2x: number = p1x - p2x;
    const r2y: number = p1y - p2y;
    const r2z: number = p1z - p2z;
    const cot2: number = (l2x * r2x + l2y * r2y + l2z * r2z) / area2 / 2;
    add(v0, v1, cot2);
    add(v1, v0, cot2);
  }
  for (let f: number = 0; f < faceVertices.length; f += 4) {
    const v0: number = faceVertices[f]!;
    const v1: number = faceVertices[f + 1]!;
    const v2: number = faceVertices[f + 2]!;
    const v3: number = faceVertices[f + 3]!;
    addTriangle(v0, v1, v2);
    addTriangle(v0, v2, v3);
  }
  let scale: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const m: number = mass[i]!;
    if (m <= 0) throw new Error(`fitting metric vertex ${i} has no area`);
    for (const weight of rows[i]!.values())
      scale += (weight * weight) / m / count;
  }
  if (scale <= 0) throw new Error("fitting metric has no bending energy");
  for (let i: number = 0; i < count; ++i) {
    const divisor: number = Math.sqrt(mass[i]! * scale);
    const row: Map<number, number> = rows[i]!;
    for (const [index, weight] of row) row.set(index, weight / divisor);
  }
  return rows;
}
