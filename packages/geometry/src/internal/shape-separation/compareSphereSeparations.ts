import { compareSeparationGaps } from "./compareSeparationGaps";
import { sphereSeparationGrid } from "./sphereSeparationGrid";

/**
 * Compare the signed gaps of two sphere pairs on the same placements.
 *
 * A and C use the first placement. B and D use the second. Each local
 * centre starts at its scalar offset. With a separate centre, the array
 * supplies offsets from it. Negate an inner radius for containment.
 *
 * @returns The sign of the gap of A and B less the gap of C and D.
 */
export function compareSphereSeparations(
  placedA: Float64Array,
  atA: number,
  placedB: Float64Array,
  atB: number,
  a: Float64Array,
  i: number,
  ra: number,
  b: Float64Array,
  j: number,
  rb: number,
  c: Float64Array,
  k: number,
  rc: number,
  d: Float64Array,
  l: number,
  rd: number,
  centreA?: Float64Array,
  centreB?: Float64Array,
  centreC?: Float64Array,
  centreD?: Float64Array,
): -1 | 0 | 1 {
  const first = sphereSeparationGrid(
    placedA, atA, placedB, atB, a, i, b, j, ra, rb, false, centreA, centreB,
  );
  const second = sphereSeparationGrid(
    placedA, atA, placedB, atB, c, k, d, l, rc, rd, false, centreC, centreD,
  );
  return compareSeparationGaps(first, second);
}
