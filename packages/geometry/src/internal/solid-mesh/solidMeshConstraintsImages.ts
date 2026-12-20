export function solidMeshConstraintsImages(
  value: number,
  first: number,
  last: number,
  period: number | undefined,
  out: number[] = [],
): number[] {
  if (period === undefined) {
    out[0] = 0;
    if (out.length !== 1) out.length = 1;
    return out;
  }
  const middle: number = first === last ? first : first / 2 + last / 2;
  const nearest: number = Math.round((middle - value) / period);
  out[0] = nearest - 1;
  out[1] = nearest;
  out[2] = nearest + 1;
  if (out.length !== 3) out.length = 3;
  return out;
}
