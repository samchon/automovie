/**
 * Find the body to which a link among all solids belongs.
 *
 * @param first Number of the first link of each body, or -1.
 * @returns The number of the body, or -1.
 */
export function bodyOfSolid(first: Int32Array, solid: number): number {
  return first.reduce((found: number, start: number, body: number): number => (
    start >= 0 && start <= solid && (found < 0 || start > first[found]!) ? body : found
  ), -1);
}
