import { mixCoordinate } from "../curve/engineCurveMath64/mixCoordinate";

/** De Casteljau evaluation keeps constant coordinates exact without a temporary row. */
export function evaluateCubicScalar(
  a: number, b: number, c: number, d: number, t: number,
): number {
  if (t === 0) return a;
  if (t === 1) return d;
  const ab: number = mixCoordinate(a, b, t);
  const bc: number = mixCoordinate(b, c, t);
  const cd: number = mixCoordinate(c, d, t);
  const left: number = mixCoordinate(ab, bc, t);
  const right: number = mixCoordinate(bc, cd, t);
  return mixCoordinate(left, right, t);
}
