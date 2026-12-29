import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import type { IExactTriangleWitness } from "../triangle-geometry/IExactTriangleWitness";

/** Check a finite inclusive radius without rounding its square. */
export function withinSurfaceRadius({ residual, denominator }: IExactTriangleWitness, radius: number): boolean {
  const { significand, exponent } = decomposeFiniteBinary64(radius);
  const square: bigint = significand * significand * denominator;
  return exponent <= 0
    ? (residual << BigInt(-2 * exponent)) <= square
    : residual <= (square << BigInt(2 * exponent));
}
