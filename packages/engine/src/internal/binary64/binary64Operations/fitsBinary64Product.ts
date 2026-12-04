/**
 * Whether a product's magnitude stays within binary64, tested before the
 * product is formed.
 *
 * @param x The first factor.
 * @param y The second factor.
 * @returns Whether `x y` does not overflow.
 */
export function fitsBinary64Product(x: number, y: number): boolean {
  return y === 0 || Math.abs(x) <= Number.MAX_VALUE / Math.abs(y);
}
