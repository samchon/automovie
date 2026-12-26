/** Four control values over a span of the cubic whose coefficients count from its begin. */
export function monomialControls(
  cubic: Float64Array,
  seconds: number,
): readonly number[] {
  const [a, b, c, d] = [
    cubic[0]!,
    cubic[1]! * seconds,
    cubic[2]! * (seconds * seconds),
    cubic[3]! * seconds * (seconds * seconds),
  ];
  return [a, a + b / 3, a + (2 * b + c) / 3, a + b + c + d];
}
