/** De Casteljau evaluation keeps constant coordinates exact without a temporary row. */
export function evaluateCubicScalar(
  a: number, b: number, c: number, d: number, t: number,
): number {
  if (t === 0) return a;
  if (t === 1) return d;
  const ab: number = a + t * (b - a);
  const bc: number = b + t * (c - b);
  const cd: number = c + t * (d - c);
  const left: number = ab + t * (bc - ab);
  const right: number = bc + t * (cd - bc);
  return left + t * (right - left);
}
