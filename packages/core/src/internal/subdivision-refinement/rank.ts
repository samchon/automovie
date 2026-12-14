/*
 * Rule rank by sharp edge count: 0 smooth or dart, 1 crease, 2 corner.
 */
export function rank(sharp: number): number {
  return sharp <= 1 ? 0 : sharp === 2 ? 1 : 2;
}
