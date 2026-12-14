/**
 * Admit an actual pair once; no coordinate is clamped into the interval.
 * Returns whether the whole-turn index of both coordinates is representable.
 */
export function appendBilinearPair(
  points: number[],
  a: number | null | undefined,
  b: number | null | undefined,
): boolean {
  if (a === undefined || b === undefined) return false;
  if (a === null || b === null) return true;

  // Coordinates are finite, so === merges +/-0. The actual first pair keeps its
  // original coordinate signs.
  for (let offset: number = 0; offset < points.length; offset += 2)
    if (points[offset] === a && points[offset + 1] === b) return true;
  points.push(a, b);
  return true;
}
