import {
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  makeMotionKeyFraction,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { AnalyticCenterPath } from "./AnalyticCenterPath";
import type { Cubic } from "./Cubic";
import type { FractionVector } from "./FractionVector";
import type { IHermiteCell } from "./IHermiteCell";
import type { Scalar } from "./Scalar";
import { ZERO_VECTOR } from "./ZERO_VECTOR";
import { addScaled } from "./addScaled";
import { cellFraction } from "./cellFraction";
import { evaluateCubic } from "./evaluateCubic";
import { scaleVector } from "./scaleVector";

/** Expresses a prepared centre on a merged cell's unit fraction. */
export function restrictCenter(
  path: AnalyticCenterPath,
  cell: IHermiteCell | undefined,
  start: number,
  epoch: Scalar,
  duration: Scalar,
): Cubic {
  if (path.type === "affine")
    return [
      path.at(start)!,
      scaleVector(path.velocity, duration),
      ZERO_VECTOR,
      ZERO_VECTOR,
    ];
  const source: IHermiteCell = cell!;
  if (
    source.start === start &&
    compareMotionKeyFractions(source.duration, duration) === 0
  )
    return source.coefficients;
  // Substitute u = shift + scale * v in the prepared power form.
  const u: Scalar = cellFraction(source, epoch);
  const s: Scalar = divideMotionKeyFractions(duration, source.duration);
  const s2: Scalar = multiplyMotionKeyFractions(s, s);
  const [, b, c, d]: Cubic = source.coefficients;
  const shiftedC: FractionVector = addScaled(
    c,
    d,
    scaleMotionKeyFraction(u, 3n),
  );
  const shiftedB: FractionVector = addScaled(
    b,
    addScaled(
      scaleVector(c, makeMotionKeyFraction(2n)),
      d,
      scaleMotionKeyFraction(u, 3n),
    ),
    u,
  );
  return [
    evaluateCubic(source.coefficients, u),
    scaleVector(shiftedB, s),
    scaleVector(shiftedC, s2),
    scaleVector(d, multiplyMotionKeyFractions(s2, s)),
  ];
}
