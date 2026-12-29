import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftChart } from "./ILoftChart";
import type { ILoftPlace } from "./ILoftPlace";

/**
 * Stand on the curved skin over a place of a flat triangle.
 *
 * The skin rises over the triangle by half the mean depth under the tangent planes
 * of its corners, as `finishLoftSolidReading` lifts a reading.
 */
export function standOnLoft(
  { solid: { positions, normals, period }, stations, rows, turns, columns, wide }: ILoftChart,
  cell: number,
  vertices: readonly [number, number, number],
  shares: readonly [number, number, number],
): ILoftPlace {
  let nx: number = 0;
  let ny: number = 0;
  let nz: number = 0;
  let fx: number = 0;
  let fy: number = 0;
  let fz: number = 0;
  let heights: number = 0;
  for (let i: number = 0; i < 3; ++i) {
    const o: number = 3 * vertices[i]!;
    const share: number = shares[i]!;
    const x: number = positions[o]!;
    const y: number = positions[o + 1]!;
    const z: number = positions[o + 2]!;
    const a: number = share * normals[o]!;
    const b: number = share * normals[o + 1]!;
    const c: number = share * normals[o + 2]!;
    nx += a;
    ny += b;
    nz += c;
    fx += share * x;
    fy += share * y;
    fz += share * z;
    heights += a * x;
    heights += b * y;
    heights += c * z;
  }
  const size: number = hypotBinary64(nx, ny, nz) || 1;
  const rise: number = (heights - nx * fx - ny * fy - nz * fz) / 2;

  const across: number = columns.length;
  const row: number = Math.floor(cell / across);
  const column: number = cell - row * across;
  const count: number = positions.length / 3;
  const tip: number = period === 0 ? 1 : 0;
  const rawRow: number = rows[row]!;
  const first: number = columns[column]!;
  let along: number = 0;
  let round: number = 0;
  let ring: number = 0;
  for (let i: number = 0; i < 3; ++i) {
    const id: number = vertices[i]! - tip;
    const at: number = Math.floor(id / wide);
    // The upper side of the last row of a ring is its first sketch.
    if (at + tip !== rawRow) along += shares[i]!;
    if (tip && (id < 0 || id >= count - 2)) continue;
    ring += shares[i]!;
    if (id - at * wide !== first) round += shares[i]!;
  }
  return {
    distance: 0,
    at: [
      fx + rise * nx / size,
      fy + rise * ny / size,
      fz + rise * nz / size,
    ],
    normal: [nx / size, ny / size, nz / size],
    vertices: [...vertices],
    shares: [...shares],
    rise,
    cell,
    station: stations[row]! + along * (stations[row + 1]! - stations[row]!),
    turn: turns[column]! + (ring > 0 ? round / ring : 0) * (turns[column + 1]! - turns[column]!),
  };
}
