/** Whether `x * y` stays within binary64, tested before forming it. */
export function fitsBinary64Product(x: number, y: number): boolean {
  if (x === 0 || y === 0) return true;
  const ax: number = Math.abs(x);
  const ay: number = Math.abs(y);
  const q: number = Number.MAX_VALUE / ay;
  return ax < q || (ax === q && Math.abs(x * y) < Infinity);
}
