export function solidCycleShift(
  v: number,
  reference: number,
  period: number | undefined,
): number {
  return period === undefined
    ? v
    : v + period * Math.round((reference - v) / period);
}
