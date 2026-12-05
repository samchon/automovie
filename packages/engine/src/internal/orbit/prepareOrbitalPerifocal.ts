import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IOrbitalPerifocal } from "./IOrbitalPerifocal";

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
    periapsis: world(co * cw - so * sw * ci, so * cw + co * sw * ci, sw * si),
    quadrature: world(
      -co * sw - so * cw * ci,
      -so * sw + co * cw * ci,
      cw * si,
    ),
    normal: world(so * si, -co * si, ci),
  };
}

function world(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x: y, y: z, z: x };
}
