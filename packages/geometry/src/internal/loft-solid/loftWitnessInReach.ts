import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import type { ILoftExactWitness } from "./ILoftExactWitness";

/** Compare the exact squared distance with the square of an open, finite radius. */
export function loftWitnessInReach(
  { residual, denominator }: ILoftExactWitness,
  reach: number,
): boolean {
  const { significand, exponent } = decomposeFiniteBinary64(reach);
  const square: bigint = significand * significand * denominator;
  return exponent <= 0
    ? (residual << BigInt(-2 * exponent)) < square
    : residual < (square << BigInt(2 * exponent));
}
