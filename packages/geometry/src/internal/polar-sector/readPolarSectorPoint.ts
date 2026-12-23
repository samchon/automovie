import type { IAutoMoviePolarSector } from "../../geometry/curve/IAutoMoviePolarSector";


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
  const c: number = Math.cos(phi);
  const s: number = Math.sin(phi);
  return [
    [r * c, r * s],
    [r1 * c - r * s, r1 * s + r * c],
    [(r2 - r) * c - 2 * r1 * s, (r2 - r) * s + 2 * r1 * c],
  ];
}
