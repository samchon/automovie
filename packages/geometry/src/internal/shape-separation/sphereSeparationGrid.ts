import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import type { ISphereSeparationGrid } from "./ISphereSeparationGrid";

/**
 * Rotate and translate both local centres without intermediate rounding.
 *
 * Apply each optional solid turn before adding the local origin, then
 * the link turn. A mesh supplies both quaternions in order because its
 * packed pose already combines the rotations for the search.
 */
export function sphereSeparationGrid(
  placedA: Float64Array,
  atA: number,
  placedB: Float64Array,
  atB: number,
  a: Float64Array,
  i: number,
  b: Float64Array,
  j: number,
  radiusA: number,
  radiusB: number,
  centred: boolean = false,
  centreA?: Float64Array,
  centreB?: Float64Array,
  vertices?: Float64Array,
  translationError?: Float64Array,
  secondError?: Float64Array,
  turns?: Float64Array,
  secondTurns?: Float64Array,
  secondVertices?: Float64Array,
): ISphereSeparationGrid {
  // Keep the two frame origins separate from the offsets they carry.
  const inputs: number[] = [
    1, radiusA, radiusB,
    placedA[atA]!, placedA[atA + 1]!, placedA[atA + 2]!,
    placedB[atB]!, placedB[atB + 1]!, placedB[atB + 2]!,
    ...(centred ? [] : [
      a[i]!, a[i + 1]!, a[i + 2]!,
      placedA[atA + 3]!, placedA[atA + 4]!, placedA[atA + 5]!, placedA[atA + 6]!,
      b[j]!, b[j + 1]!, b[j + 2]!,
      placedB[atB + 3]!, placedB[atB + 4]!, placedB[atB + 5]!, placedB[atB + 6]!,
    ]),
    ...(centreA ? [centreA[0]!, centreA[1]!, centreA[2]!] : []),
    ...(centreB ? [centreB[0]!, centreB[1]!, centreB[2]!] : []),
  ];
  const solidA = inputs.length;
  if (turns) inputs.push(...turns);
  const solidB = inputs.length;
  if (secondTurns) inputs.push(...secondTurns);
  const low: number = inputs.length;
  if (translationError) inputs.push(translationError[0]!, translationError[1]!, translationError[2]!);
  if (secondError) inputs.push(secondError[0]!, secondError[1]!, secondError[2]!);
  const start: number = inputs.length;
  if (vertices)
    for (const coordinate of vertices) inputs.push(coordinate);
  const split = inputs.length;
  if (secondVertices)
    for (const coordinate of secondVertices) inputs.push(coordinate);
  const grid: bigint[] = finiteBinary64Grid(inputs);
  if (translationError)
    for (let k: number = 0; k < 3; ++k) grid[3 + k] = grid[3 + k]! + grid[low + k]!;
  if (secondError)
    for (let k: number = 0; k < 3; ++k) grid[6 + k] = grid[6 + k]! + grid[start - 3 + k]!;
  const unit = grid[0]!;
  const square = unit * unit;
  // Each turn introduces two further powers of the grid unit.
  const inner = turns || secondTurns ? square : 1n;
  const factor = centred ? 1n : square * inner;
  const linkA = turns?.length === 8 ? solidA + 4 : 12;
  const linkB = secondTurns?.length === 8 ? solidB + 4 : 19;
  let x = 0n, y = 0n, z = 0n;
  if (!centred) {
    local(9, turns ? solidA : undefined);
    local(16, secondTurns ? solidB : undefined);
    for (let k = 0; k < 3; ++k) {
      if (centreA) grid[9 + k] = grid[9 + k]! + grid[23 + k]! * inner;
      if (centreB) grid[16 + k] = grid[16 + k]! + grid[(centreA ? 26 : 23) + k]! * inner;
    }
  }
  grid[1] = grid[1]! * factor;
  grid[2] = grid[2]! * factor;
  const scale: number = 1 - (unit * factor).toString(2).length;
  let squared: bigint = 0n;
  if (!centred) rotate(linkA, 9);
  const ax = x, ay = y, az = z;
  if (!centred) rotate(linkB, 16);
  placeAxis(0, ax, x);
  placeAxis(1, ay, y);
  placeAxis(2, az, z);
  // Rotate the two sets of offsets independently, then add their exact
  // world centres. Two capsule axes need both on the same grid.
  if (!centred && !turns && !secondTurns && split === grid.length &&
    split - start >= 24 && (split - start) % 3 === 0) {
    placeFirstVertices();
  } else for (let at = start; at < grid.length; at += 3) {
    const first = at < split;
    const link = first ? linkA : linkB;
    const centre = first ? 3 : 6;
    local(at, first ? (turns ? solidA : undefined) : (secondTurns ? solidB : undefined));
    rotate(link, at);
    grid[at] = grid[centre]! + x;
    grid[at + 1] = grid[centre + 1]! + y;
    grid[at + 2] = grid[centre + 2]! + z;
  }
  return { grid, radius: grid[1]! + grid[2]!, squared, scale, denominator: 1n };

  function placeFirstVertices(): void {
    // Expand the shared link turn once. Keep the grid unit squared on
    // the diagonal even when the quaternion is not exactly unit length.
    const qx = grid[linkA]!, qy = grid[linkA + 1]!, qz = grid[linkA + 2]!, w = grid[linkA + 3]!;
    const dx = qx + qx, dy = qy + qy, dz = qz + qz;
    const xx = dx * qx, yy = dy * qy, zz = dz * qz;
    const xy = dx * qy, xz = dx * qz, yz = dy * qz;
    const wx = w * dx, wy = w * dy, wz = w * dz;
    const m00 = square - yy - zz, m01 = xy - wz, m02 = xz + wy;
    const m10 = xy + wz, m11 = square - xx - zz, m12 = yz - wx;
    const m20 = xz - wy, m21 = yz + wx, m22 = square - xx - yy;
    for (let at = start; at < split; at += 3) {
      const vx = grid[at]!, vy = grid[at + 1]!, vz = grid[at + 2]!;
      grid[at] = grid[3]! + m00 * vx + m01 * vy + m02 * vz;
      grid[at + 1] = grid[4]! + m10 * vx + m11 * vy + m12 * vz;
      grid[at + 2] = grid[5]! + m20 * vx + m21 * vy + m22 * vz;
    }
  }

  function placeAxis(axis: number, offsetA: bigint, offsetB: bigint): void {
    // Reuse the translation slots for the exact world centres.
    grid[3 + axis] = grid[3 + axis]! * factor + offsetA;
    grid[6 + axis] = grid[6 + axis]! * factor + offsetB;
    const difference: bigint = grid[6 + axis]! - grid[3 + axis]!;
    squared += difference * difference;
  }

  function local(at: number, q: number | undefined): void {
    if (q === undefined) {
      if (inner !== 1n)
        for (let k = 0; k < 3; ++k) grid[at + k] = grid[at + k]! * inner;
      return;
    }
    rotate(q, at);
    grid[at] = x;
    grid[at + 1] = y;
    grid[at + 2] = z;
  }

  function rotate(q: number, vector: number): void {
    const qx = grid[q]!, qy = grid[q + 1]!, qz = grid[q + 2]!, w = grid[q + 3]!;
    const vx = grid[vector]!, vy = grid[vector + 1]!, vz = grid[vector + 2]!;
    const cx = 2n * (qy * vz - qz * vy);
    const cy = 2n * (qz * vx - qx * vz);
    const cz = 2n * (qx * vy - qy * vx);
    x = vx * square + w * cx + qy * cz - qz * cy;
    y = vy * square + w * cy + qz * cx - qx * cz;
    z = vz * square + w * cz + qx * cy - qy * cx;
  }
}
