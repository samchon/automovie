import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import type { ILoftExactWitness } from "./ILoftExactWitness";
import type { ILoftSolid } from "./ILoftSolid";
import { exactLoftWitness } from "./exactLoftWitness";
import { sameLoftFeature } from "./sameLoftFeature";

/** Resolve an open-radius decision or a rounded tie before using the ordinal. */
export function compareLoftWitness(
  solid: Pick<ILoftSolid, "positions" | "triangles">, k: number, x: number, y: number, z: number, reach: number,
  d: number, best: number, ceiling: number, nearest: number, s: number, t: number, shared: Float64Array,
): boolean {
  if (!(d < Infinity)) return false;
  if (best === Infinity || reach <= 0) return d < best;
  // The current ceiling includes projection and final rounding error.
  // The candidate stores its own projection error beside its shares.
  const error: number = shared[0]! + (8 * Number.EPSILON * d + 8 * Number.MIN_VALUE);
  if (d + error < best - (ceiling - best)) return true;
  if (d - error > ceiling) return false;
  if (nearest < 0) {
    const { residual, denominator } = exactLoftWitness(solid, k, x, y, z);
    const { significand, exponent } = decomposeFiniteBinary64(reach);
    const square: bigint = significand * significand * denominator;
    return exponent <= 0
      ? (residual << BigInt(-2 * exponent)) < square
      : residual < (square << BigInt(2 * exponent));
  }
  if (sameLoftFeature(solid, k, nearest, x, y, z, shared[1]!, shared[2]!, s, t))
    return k < nearest;
  const a: ILoftExactWitness = exactLoftWitness(solid, k, x, y, z);
  const b: ILoftExactWitness = exactLoftWitness(solid, nearest, x, y, z);
  const left: bigint = a.residual * b.denominator;
  const right: bigint = b.residual * a.denominator;
  return left < right || (left === right && k < nearest);
}
