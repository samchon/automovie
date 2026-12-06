/** Lame field of a unit super-ellipse. */
export function humanHeadMathLame(a: number, b: number, n: number): number {
  return (Math.abs(a) ** n + Math.abs(b) ** n) ** (1 / n);
}
