import {
  roundMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";

/**
 * Fit the modified Akima tangent at a key from the four surrounding slopes.
 *
 * Godot 7c97c297793ce4711679491d34693a5719a79ebe, animation.cpp:2519–2531.
 */
export function makimaMotionKeyTangent(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
  c: IMotionKeyFraction,
  d: IMotionKeyFraction,
): number {
  // Each weight is |x - y| + |x + y| / 2. Multiply both weights by
  // twice the product of all four denominators. In each weighted slope,
  // its own denominator cancels. The final rounding needs no GCD.
  function weight(x: IMotionKeyFraction, y: IMotionKeyFraction): bigint {
    const u: bigint = x.numerator * y.denominator;
    const v: bigint = y.numerator * x.denominator;
    const diff: bigint = u - v;
    const sum: bigint = u + v;
    return ((diff < 0n ? -diff : diff) << 1n) + (sum < 0n ? -sum : sum);
  }
  let fitted: IMotionKeyFraction = b;
  // Both weights vanish only if all four slopes are zero. Even when
  // supplied unreduced, two zero inner slopes always give zero.
  if (b.numerator === 0n && c.numerator === 0n) return 0;
  if (b.numerator !== c.numerator || b.denominator !== c.denominator) {
    const left: bigint = weight(d, c) * a.denominator;
    const right: bigint = weight(b, a) * d.denominator;
    fitted = {
      numerator: left * b.numerator + right * c.numerator,
      denominator: left * b.denominator + right * c.denominator,
    };
  }
  const nearest: number = roundMotionKeyFraction(fitted);
  return Math.abs(nearest) === Infinity
    ? Math.sign(nearest) * Number.MAX_VALUE
    : nearest;
}
