import {
  addMotionKeyFractions,
  divideMotionKeyFractions,
  roundMotionKeyFraction,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IRoundState } from "./IRoundState";
import type { Scalar } from "./Scalar";

/** Encloses separation from the exact squared distance between axes. */
export function gap(
  state: IRoundState,
  radius: Scalar,
  radiusSquare: Scalar,
): readonly [number, number] {
  if (state.sign === 0) return [0, 0];
  const normLower: number = sqrtMotionKeyFraction(state.square, -1);
  const normUpper: number = sqrtMotionKeyFraction(state.square, 1);
  const lo: number = roundMotionKeyFraction(
    subtractMotionKeyFractions(toMotionKeyFraction(normLower), radius),
    -1,
  );
  const hi: number =
    normUpper === Infinity
      ? Infinity
      : roundMotionKeyFraction(
          subtractMotionKeyFractions(toMotionKeyFraction(normUpper), radius),
          1,
        );
  if (lo > 0 || hi < 0 || normUpper === Infinity) return [lo, hi];

  // Rationalize the difference when the rounded norm conceals its sign.
  const numerator: Scalar = subtractMotionKeyFractions(
    state.square,
    radiusSquare,
  );
  const denominatorLower: Scalar = addMotionKeyFractions(
    toMotionKeyFraction(normLower),
    radius,
  );
  const denominatorUpper: Scalar = addMotionKeyFractions(
    toMotionKeyFraction(normUpper),
    radius,
  );
  return [
    roundMotionKeyFraction(
      divideMotionKeyFractions(
        numerator,
        state.sign > 0 ? denominatorUpper : denominatorLower,
      ),
      -1,
    ),
    roundMotionKeyFraction(
      divideMotionKeyFractions(
        numerator,
        state.sign > 0 ? denominatorLower : denominatorUpper,
      ),
      1,
    ),
  ];
}
