/**
 * Whether a computed value stayed inside the range of binary64.
 *
 * Several terms that overflow can cancel to no number at all, which this tells
 * as well as an infinity.
 */
export function representableBinary64(value: number): boolean {
  return Math.abs(value) <= Number.MAX_VALUE;
}
