import {
  MOTION_KEY_ONE,
  divideMotionKeyFractions,
  makeMotionKeyFraction,
  maxMotionKeyFraction,
  multiplyMotionKeyFractions,
  sqrtMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { Cubic } from "./Cubic";
import type { FractionVector } from "./FractionVector";
import type { IHermiteCell } from "./IHermiteCell";
import { addScaled } from "./addScaled";
import { dot } from "./dot";

/** Bound the three quadratic Bezier velocity controls of a Hermite cell. */
export function cellSpeed(cell: IHermiteCell): number {
  // The velocity control vectors are B, B + C, and B + 2C + 3D on
  // the unit cell. The fixed pose orientation makes this a material bound.
  const [, first, quadratic, cubic]: Cubic = cell.coefficients;
  const middle: FractionVector = addScaled(first, quadratic, MOTION_KEY_ONE);
  const last: FractionVector = addScaled(
    addScaled(middle, quadratic, MOTION_KEY_ONE),
    cubic,
    makeMotionKeyFraction(3n),
  );
  return sqrtMotionKeyFraction(
    divideMotionKeyFractions(
      maxMotionKeyFraction(
        dot(first, first),
        maxMotionKeyFraction(dot(middle, middle), dot(last, last)),
      ),
      multiplyMotionKeyFractions(cell.duration, cell.duration),
    ),
    1,
  );
}
