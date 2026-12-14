export function solidMeshConstraintsImages(
  value: number,
  first: number,
  last: number,
  period: number | undefined,
): number[] {
  if (period === undefined) return [0];
  const middle: number = first === last ? first : first / 2 + last / 2;
  const nearest: number = Math.round((middle - value) / period);
  return [nearest - 1, nearest, nearest + 1];
}
