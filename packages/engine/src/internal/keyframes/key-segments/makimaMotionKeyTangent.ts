import {
  absMotionKeyFraction,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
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
  // Equal adjacent slopes always yield that exact slope regardless of weights.
  if (b.numerator === c.numerator && b.denominator === c.denominator) {
    if (b.numerator === 0n) return 0;
    const nearest: number = roundMotionKeyFraction(b);
    return Math.abs(nearest) === Infinity
      ? Math.sign(nearest) * Number.MAX_VALUE
      : nearest;
  }
  function weight(next: IMotionKeyFraction, prev: IMotionKeyFraction): IMotionKeyFraction {
    return addMotionKeyFractions(
      absMotionKeyFraction(subtractMotionKeyFractions(next, prev)),
      scaleMotionKeyFraction(
        absMotionKeyFraction(addMotionKeyFractions(next, prev)),
        1n,
        2n,
      ),
    );
  }
  const left: IMotionKeyFraction = weight(d, c);
  const right: IMotionKeyFraction = weight(b, a);
  const weightSum: IMotionKeyFraction = addMotionKeyFractions(left, right);
  const fitted: IMotionKeyFraction =
    weightSum.numerator === 0n
      ? scaleMotionKeyFraction(addMotionKeyFractions(b, c), 1n, 2n)
      : divideMotionKeyFractions(
          addMotionKeyFractions(
            multiplyMotionKeyFractions(left, b),
            multiplyMotionKeyFractions(right, c),
          ),
          weightSum,
        );
  const nearest: number = roundMotionKeyFraction(fitted);
  // Rounding the exact fit can overflow binary64.
  return Math.abs(nearest) === Infinity
    ? Math.sign(nearest) * Number.MAX_VALUE
    : nearest;
}
