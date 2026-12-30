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
  for (let axis: number = 0; axis < 3; ++axis) {
    // Reuse the translation slots for the exact world centres.
    grid[3 + axis] = grid[3 + axis]! * factor + (centred ? 0n : rotated(linkA, axis, 9));
    grid[6 + axis] = grid[6 + axis]! * factor + (centred ? 0n : rotated(linkB, axis, 16));
    const difference: bigint = grid[6 + axis]! - grid[3 + axis]!;
    squared += difference * difference;
  }
  // Rotate the two sets of offsets independently, then add their exact
  // world centres. Two capsule axes need both on the same grid.
  for (let at = start; at < grid.length; at += 3) {
    const first = at < split;
    const link = first ? linkA : linkB;
    const centre = first ? 3 : 6;
    local(at, first ? (turns ? solidA : undefined) : (secondTurns ? solidB : undefined));
    const x = rotated(link, 0, at);
    const y = rotated(link, 1, at);
    const z = rotated(link, 2, at);
    grid[at] = grid[centre]! + x;
    grid[at + 1] = grid[centre + 1]! + y;
    grid[at + 2] = grid[centre + 2]! + z;
  }
  return { grid, radius: grid[1]! + grid[2]!, squared, scale, denominator: 1n };

  function local(at: number, q: number | undefined): void {
    if (q === undefined) {
      if (inner !== 1n)
        for (let k = 0; k < 3; ++k) grid[at + k] = grid[at + k]! * inner;
      return;
    }
    const x = rotated(q, 0, at);
    const y = rotated(q, 1, at);
    const z = rotated(q, 2, at);
    grid[at] = x;
    grid[at + 1] = y;
    grid[at + 2] = z;
  }

  function rotated(q: number, axis: number, vector: number): bigint {
    const next: number = (axis + 1) % 3;
    const last: number = (axis + 2) % 3;
    return grid[vector + axis]! * square + grid[q + 3]! * cross(axis) +
      grid[q + next]! * cross(last) - grid[q + last]! * cross(next);

    function cross(k: number): bigint {
      const u: number = (k + 1) % 3;
      const v: number = (k + 2) % 3;
      return 2n * (grid[q + u]! * grid[vector + v]! - grid[q + v]! * grid[vector + u]!);
    }
  }
}
