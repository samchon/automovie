/** Cubic smooth minimum over an absolute width, C2 as {@link softMax}. */
export function humanHeadMathSoftMin(
  a: number,
  b: number,
  width: number,
): number {
  const h: number = Math.max(width - Math.abs(a - b), 0) / width;
  return Math.min(a, b) - (h * h * h * width) / 6;
}
