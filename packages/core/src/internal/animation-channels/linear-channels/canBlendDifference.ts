export function canBlendDifference(
  start: number,
  end: number,
  difference: number,
): boolean {
  return Math.abs(difference) !== Infinity ||
    Math.abs(start) === Infinity ||
    Math.abs(end) === Infinity;
}
