/** Whether a miss, counted in tolerances of its wish, leaves the wish met. */
export function isMet(miss: number): boolean {
  return miss <= 1;
}
