import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import type { IExactTriangleWitness } from "../triangle-geometry/IExactTriangleWitness";

/** Check a finite radius without rounding its square. */
export function withinSurfaceRadius(
  { residual, denominator }: IExactTriangleWitness,
  radius: number,
  inclusive: boolean = true,
): boolean {
  const { significand, exponent } = decomposeFiniteBinary64(radius);
  const square: bigint = significand * significand * denominator;
  const left: bigint = exponent < 0 ? residual << BigInt(-2 * exponent) : residual;
  const right: bigint = exponent > 0 ? square << BigInt(2 * exponent) : square;
  return inclusive ? left <= right : left < right;
}
