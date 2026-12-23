/** Least common multiple of two positive whole numbers. */
export function leastCommonMultiple(a: number, b: number): number {
  let x: number = a;
  let y: number = b;
  while (y !== 0) [x, y] = [y, x % y];
  return (a / x) * b;
}
