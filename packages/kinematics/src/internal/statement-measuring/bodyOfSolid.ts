/**
 * Find the body to which a link among all solids belongs.
 *
 * @param first Number of the first link of each body, or -1.
 * @returns The number of the body, or -1.
 */
export function bodyOfSolid(first: Int32Array, solid: number): number {
  let found: number = -1;
  let bestStart: number = -1;
  for (let body: number = 0; body < first.length; ++body) {
    const start: number = first[body]!;
    if (start >= 0 && start <= solid && (found < 0 || start > bestStart)) {
      found = body;
      bestStart = start;
    }
  }
  return found;
}
