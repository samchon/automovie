import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import { hypotBinary64 } from "../../binary64/binary64Operations";

/**
 * Convert a Cartesian point jet to a polar jet on a regular positive ray.
 *
 * Returns `null` at the origin or where the ray does not advance in phase.
 */
export function polar(
  c: readonly [number, number, number, number, number, number],
): IAutoMoviePolarSector.Jet | null {
  const scale: number = hypotBinary64(c[0], c[1]);
  if (scale === 0) return null;
  const normalized: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
  ] = c.map((value: number): number => value / scale) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const rho: number = hypotBinary64(normalized[0], normalized[1]);
  const rt: number =
    (normalized[0] * normalized[2] + normalized[1] * normalized[3]) / rho;
  const pt: number =
    (normalized[0] * normalized[3] - normalized[1] * normalized[2]) /
    (rho * rho);
  if (pt <= 0) return null;
  const rtt: number =
    (normalized[2] ** 2 +
      normalized[3] ** 2 +
      normalized[0] * normalized[4] +
      normalized[1] * normalized[5] -
      rt * rt) /
    rho;
  const ptt: number =
    (normalized[0] * normalized[5] - normalized[1] * normalized[4]) /
      (rho * rho) -
    (2 * pt * rt) / rho;
  return [
    rho * scale,
    (rt / pt) * scale,
    ((rtt * pt - rt * ptt) / (pt * pt * pt)) * scale,
  ];
}
