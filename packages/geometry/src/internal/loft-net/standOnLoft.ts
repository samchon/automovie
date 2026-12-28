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
  const n: [number, number, number] = [0, 0, 0];
  const flat: [number, number, number] = [0, 0, 0];
  let heights: number = 0;
  for (let i: number = 0; i < 3; ++i)
    for (let a: number = 0; a < 3; ++a) {
      const o: number = 3 * vertices[i]! + a;
      n[a]! += shares[i]! * normals[o]!;
      flat[a]! += shares[i]! * positions[o]!;
      heights += shares[i]! * normals[o]! * positions[o]!;
    }
  const size: number = hypotBinary64(...n) || 1;
  const rise: number = (heights -
    n[0] * flat[0] -
    n[1] * flat[1] -
    n[2] * flat[2]) /
    2;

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
      flat[0] + rise * n[0] / size,
      flat[1] + rise * n[1] / size,
      flat[2] + rise * n[2] / size,
    ],
    normal: [n[0] / size, n[1] / size, n[2] / size],
    vertices: [...vertices],
    shares: [...shares],
    rise,
    cell,
    station: stations[row]! + along * (stations[row + 1]! - stations[row]!),
    turn: turns[column]! + (ring > 0 ? round / ring : 0) * (turns[column + 1]! - turns[column]!),
  };
}
