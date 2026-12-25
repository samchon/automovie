import type { IAutoMoviePolarSector } from "../../geometry/curve/IAutoMoviePolarSector";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/**
 * A section point and its first and second angle derivatives for a radius
 * jet: `p = rho e`, `p' = rho' e + rho e_perp`,
 * `p'' = (rho'' - rho) e + 2 rho' e_perp`.
 */
export function readPolarSectorPoint(
  jet: IAutoMoviePolarSector.Jet,
  phi: number,
): [number[], number[], number[]] {
  const [r, r1, r2] = jet;
  const c: number = cosBinary64(phi);
  const s: number = sinBinary64(phi);
  return [
    [r * c, r * s],
    [r1 * c - r * s, r1 * s + r * c],
    [(r2 - r) * c - 2 * r1 * s, (r2 - r) * s + 2 * r1 * c],
  ];
}
