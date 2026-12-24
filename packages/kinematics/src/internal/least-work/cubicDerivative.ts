/** The coefficients of a cubic, of its rate or of its acceleration. */
export function cubicDerivative(
  curve: Float64Array,
  order: 0 | 1 | 2,
): Float64Array {
  const [value, rate, half, third] = [
    curve[0]!,
    curve[1]!,
    curve[2]!,
    curve[3]!,
  ];
  if (order === 0) return Float64Array.of(value, rate, half, third);
  return order === 1
    ? Float64Array.of(rate, 2 * half, 3 * third, 0)
    : Float64Array.of(2 * half, 6 * third, 0, 0);
}
