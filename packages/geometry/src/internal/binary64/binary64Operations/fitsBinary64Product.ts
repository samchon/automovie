/** Test the rounded product, multiplying only at a rounded quotient tie. */
export function fitsBinary64Product(x: number, y: number): boolean {
  if (x === 0 || y === 0) return true;
  const ax: number = Math.abs(x);
  const ay: number = Math.abs(y);
  const q: number = Number.MAX_VALUE / ay;
  return ax < q || (ax === q && Math.abs(x * y) < Infinity);
}
