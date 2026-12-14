import type { IOrbitalPerifocal } from "./IOrbitalPerifocal";
import { worldOrbitalAxes } from "./worldOrbitalAxes";

/**
 * Read the perifocal basis in right-handed world axes.
 *
 * From poliastro 21fd771 (MIT), elements.py, coe_rotation_matrix. Standard
 * (x, y, z) maps to world (z, x, y), putting the pole on world +Y.
 */

export function prepareOrbitalPerifocal(
  inc: number,
  raan: number,
  argp: number,
): IOrbitalPerifocal {
  const ci: number = Math.cos(inc);
  const si: number = Math.sin(inc);
  const co: number = Math.cos(raan);
  const so: number = Math.sin(raan);
  const cw: number = Math.cos(argp);
  const sw: number = Math.sin(argp);
  return {
    periapsis: worldOrbitalAxes(
      co * cw - so * sw * ci,
      so * cw + co * sw * ci,
      sw * si,
    ),
    quadrature: worldOrbitalAxes(
      -co * sw - so * cw * ci,
      -so * sw + co * cw * ci,
      cw * si,
    ),
    normal: worldOrbitalAxes(so * si, -co * si, ci),
  };
}
