/**
 * How far a function can be from the cubic with its values and rates at both ends of a
 * span, then the same for the first and the second rate.
 *
 * The constants are those of the interpolation between two ends and hold for every
 * function whose fourth rate is nowhere above `fourth`: `h^4 / 384`, `h^3 sqrt(3) / 216`
 * and `h^2 / 12`.
 *
 * @param fourth Greatest length of the fourth rate, or infinity.
 */
export function spanErrors(
  fourth: number,
  seconds: number,
): readonly [number, number, number] {
  const square: number = seconds * seconds;
  return [
    (square * square * fourth) / 384,
    (square * seconds * fourth * Math.sqrt(3)) / 216,
    (square * fourth) / 12,
  ];
}
