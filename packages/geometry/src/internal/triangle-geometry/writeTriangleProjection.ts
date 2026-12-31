import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { sqrtMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/sqrtMotionKeyFraction";
import { SolverRefusal } from "../refusal/SolverRefusal";
import type { IExactTriangleWitness } from "./IExactTriangleWitness";

/** Round the residual length and, when requested, the affine point on the same grid. */
export function writeTriangleProjection(
  { divisor, s, t, residual, denominator }: IExactTriangleWitness,
  grid: readonly bigint[],
  out?: Float64Array | [number, number, number],
): number {
  const distance: number = sqrtMotionKeyFraction({ numerator: residual, denominator }, 0);
  if (distance === Infinity || (distance === 0 && residual !== 0n))
    throw new SolverRefusal("nonfinite", "The nearest surface distance is outside binary64.");
  if (out)
    for (let k: number = 0; k < 3; ++k)
      out[k] = roundMotionKeyFraction({
        numerator: divisor * grid[10 + k]! + s * grid[3 + k]! + t * grid[6 + k]!,
        denominator: divisor * grid[9]!,
      });
  return distance;
}
