/** Read a raw endpoint with its whole-period turn from start `a`. */
export function solidCycleWindingEnd(
  a: [number, number],
  raw: [number, number],
  period: number,
): [number, number, number] {
  const u: number = raw[0];
  const v: number = raw[1];
  return [u, v, Math.round((a[1] - v) / period)];
}
