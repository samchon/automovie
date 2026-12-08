import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

/**
 * An upper bound on a chain tip's speed: the root speed plus every joint
 * rate times its lever, summed exactly and rounded up once; undefined for a
 * negative or infinite term, mismatched rows or an overflowing sum.
 */
export function chainSpeedBound(
  root: number,
  rates: readonly number[],
  levers: readonly number[],
): number | undefined {
  if (root < 0 || root === Infinity || rates.length !== levers.length)
    return undefined;
  let speed: IMotionKeyFraction = toMotionKeyFraction(root);
  for (const [i, rate] of rates.entries()) {
    const lever: number = levers[i]!;
    if (rate < 0 || lever < 0 || rate === Infinity || lever === Infinity)
      return undefined;
    speed = addMotionKeyFractions(
      speed,
      multiplyMotionKeyFractions(
        toMotionKeyFraction(rate),
        toMotionKeyFraction(lever),
      ),
    );
  }
  const upper: number = roundMotionKeyFraction(speed, 1);
  return upper < Infinity ? upper : undefined;
}
