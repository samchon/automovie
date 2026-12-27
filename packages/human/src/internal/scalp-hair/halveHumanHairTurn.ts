/**
 * Way of a hair out of the sum of its doubled directions.
 *
 * A hair has no sign, so directions are averaged as doubled angles. Half of that angle lies
 * within a quarter turn, where its cosine is never negative.
 *
 * Derived: the half-angle rule, taken for the greater of the two values and divided for the
 * other one, so neither loses digits.
 *
 * @param cosine Cosine of the doubled angle, times any length.
 * @param sine Its sine, times the same length.
 * @param length That length. Without one the hair stands upright.
 * @returns Cosine and sine of the angle itself.
 */
export function halveHumanHairTurn(
  cosine: number, sine: number, length: number = Math.sqrt(
    cosine * cosine + sine * sine,
  ),
): readonly [number, number] {
  if (length === 0) return [1, 0];
  if (cosine >= 0) {
    const along: number = Math.sqrt((1 + cosine / length) / 2);
    return [along, sine / (2 * length * along)];
  }
  const aside: number = Math.sqrt((1 - cosine / length) / 2);
  return [Math.abs(sine) / (2 * length * aside), sine < 0 ? -aside : aside];
}
