/**
 * Whether some full-turn shift of an angle, degrees, lies in `[low, high]`.
 */
export function prepareWithin(
  angle: number,
): (
  low: number,
  high: number,
) => boolean {
  return (low: number, high: number): boolean =>
    angle + 360 * Math.ceil((low - angle) / 360) <= high;
}
