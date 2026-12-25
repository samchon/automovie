import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import { powBinary64 } from "../../binary64/binary64Operations";
import { expBinary64, hypotBinary64, logBinary64 } from "../../binary64/binary64Operations";

/**
 * Read polar slope and second derivative from direction and log curvature.
 *
 * Null where the tangent does not advance in phase.
 */
export function polarGeometry(
  point: readonly [number, number],
  tangent: readonly [number, number],
  curvature: number,
): IAutoMoviePolarSector.Jet | null {
  const rho: number = hypotBinary64(...point);
  const dot: number =
    (point[0] / rho) * tangent[0] + (point[1] / rho) * tangent[1];
  const cross: number =
    (point[0] / rho) * tangent[1] - (point[1] / rho) * tangent[0];
  if (cross <= 0) return null;
  const ratio: number = dot / cross;
  return [
    rho,
    rho * ratio,
    rho *
      (1 +
        2 * ratio * ratio -
        expBinary64(curvature + logBinary64(rho)) * powBinary64(1 + ratio * ratio, 1.5)),
  ];
}
