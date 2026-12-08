/*
 * Return the lesser of unity and the two edge-distance ratios for the fixed
 * positive edge length; the last included sample need not reach exact zero.
 */
export function edgeEnvelope(index: number, length: number, edge: number): number {
  return Math.min(1, index / edge, (length - index) / edge);
}
