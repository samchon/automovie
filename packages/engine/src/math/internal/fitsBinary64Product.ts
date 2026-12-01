/*
 * Whether a product's magnitude stays within binary64, before it is formed.
 */
export function fitsBinary64Product(x: number, y: number): boolean {
  return y === 0 || Math.abs(x) <= Number.MAX_VALUE / Math.abs(y);
}
