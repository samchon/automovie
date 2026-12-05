/** Whether `x * y` stays within binary64, tested before forming it. */
export function fitsBinary64Product(x: number, y: number): boolean {
  return y === 0 || Math.abs(x) <= Number.MAX_VALUE / Math.abs(y);
}
