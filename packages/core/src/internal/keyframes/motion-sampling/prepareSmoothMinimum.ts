/**
 * Prepare the smaller of two values with the corner where they cross rounded
 * off, so a quantity that follows whichever of two curves is lower changes
 * over from one to the other with a continuous rate.
 *
 * It is the quadratic polynomial smooth minimum: with `h = max(width - |a -
 * b|, 0) / width`, the result is `min(a, b) - h² width / 4`. It equals the
 * plain minimum wherever the two values differ by `width` or more, never
 * exceeds it, and falls below it by at most a quarter of the width, where the
 * two are equal. Its first derivative in either argument is continuous. The
 * larger of two values is the same rule negated: `-smoothMinimum(-a, -b,
 * width)`, which never falls below the plain maximum.
 *
 * @param width The difference under which the two blend, in their unit;
 *   positive.
 * @returns The reader of the two values: the rounded minimum.
 * @throws If the width is not positive.
 */
export function prepareSmoothMinimum(
  width: number,
): (a: number, b: number) => number {
  if (width <= 0) throw new Error("A smooth minimum needs a positive width");
  return (a: number, b: number): number => {
    const h: number = Math.max(width - Math.abs(a - b), 0) / width;
    return Math.min(a, b) - (h * h * width) / 4;
  };
}
