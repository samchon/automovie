import { AutoMovieGeometryGravity } from "../../physics/dynamics/AutoMovieGeometryGravity";
import { powBinary64 } from "../binary64/binary64Operations";

/**
 * Compute half the gravito-elastic bending length `(B / (rho * g))^(1/3) / 2` of a thin sheet,
 * metres.
 *
 * At half the characteristic bending length a self-weight fold spans two mesh cells without
 * artificial locking.
 *
 * @param bending Bending stiffness `B`, N·m.
 * @param massPerArea Areal mass density `rho`, kg/m².
 * @param gravity Gravitational acceleration `g`, m/s² (defaults to standard gravity).
 */
export function bendingCellLength(
  bending: number,
  massPerArea: number,
  gravity: number = AutoMovieGeometryGravity.STANDARD,
): number {
  const weight: number = massPerArea * gravity;
  return powBinary64(bending / weight, 1 / 3) / 2;
}
