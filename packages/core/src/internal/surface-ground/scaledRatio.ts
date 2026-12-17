/** Divide a rise by a width, scaling first where the quotient overflows. */
export function scaledRatio(
  value: number,
  scale: number,
  divisor: number,
): number {
  if (value === 0) return 0;
  const quotient: number = value / divisor;
  // An overflowing quotient is formed from the scaled divisor instead.
  return Math.abs(quotient) === Infinity
    ? value * (scale / divisor)
    : quotient * scale;
}
