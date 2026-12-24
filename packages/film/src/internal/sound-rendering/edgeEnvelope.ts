/**
 * Ramp a span's gain up from its start and down to its end.
 *
 * The last included sample need not reach exact zero.
 *
 * @param index The sample's index in the span.
 * @param length The span's sample count.
 * @param rise The length of the ramp up in samples; zero for none.
 * @param fall The length of the ramp down in samples; that of the ramp up when
 *   omitted.
 * @returns The lesser of one and the two edge-distance ratios.
 */
export function edgeEnvelope(
  index: number,
  length: number,
  rise: number,
  fall: number = rise,
): number {
  return Math.min(
    1,
    rise > 0 ? index / rise : 1,
    fall > 0 ? (length - index) / fall : 1,
  );
}
