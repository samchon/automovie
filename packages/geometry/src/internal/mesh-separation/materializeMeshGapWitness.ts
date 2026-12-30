import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import type { exactMeshGap } from "./exactMeshGap";

/** Round each original surface witness directly, without rounding its shares first. */
export function materializeMeshGapWitness(
  { points, denominator }: ReturnType<typeof exactMeshGap>,
): { first: number[]; second: number[] } {
  const at = (i: number): number =>
    roundMotionKeyFraction({ numerator: points[i]!, denominator });
  return { first: [at(0), at(1), at(2)], second: [at(3), at(4), at(5)] };
}
