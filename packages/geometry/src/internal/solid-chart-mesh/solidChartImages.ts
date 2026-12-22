/*
 * A nearest local sheet plus two neighbours each way; extra images reserve
 * image-count arithmetic only.
 */
export function solidChartImages(
  value: number,
  target: number,
  period: number | undefined,
): number[] {
  if (period === undefined) return [0];
  const nearest: number = Math.round((target - value) / period);
  return [nearest - 2, nearest - 1, nearest, nearest + 1, nearest + 2];
}
