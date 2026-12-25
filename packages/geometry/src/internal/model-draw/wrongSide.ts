/**
 * Whether a size lies on the side of zero that its band rules out: below zero where the band
 * is not, or at zero where the whole band lies above it.
 */
export function wrongSide(size: number, minimum: number): boolean {
  return minimum > 0 ? size <= 0 : minimum === 0 && size < 0;
}
