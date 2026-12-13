import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Harmonic } from "./Harmonic";
import type { IHarmonic } from "./IHarmonic";

/**
 * Factor the Rodrigues dot product into constant, cosine and sine terms.
 *
 * [Godot Basis::set_axis_angle](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/core/math/basis.cpp#L841)
 * uses the same decomposition in matrix form.
 */
export function prepareHarmonic(
  u: IAutoMovieVector3,
): (n: IAutoMovieVector3) => IHarmonic {
  const ux: number = u.x;
  const uy: number = u.y;
  const uz: number = u.z;
  return (n: IAutoMovieVector3): IHarmonic => {
    const nx: number = n.x;
    const ny: number = n.y;
    const nz: number = n.z;
    const axial: number = nx * ux + ny * uy + nz * uz;
    return (x: IAutoMovieVector3): Harmonic => {
      const xx: number = x.x;
      const xy: number = x.y;
      const xz: number = x.z;
      const along: number = axial * (ux * xx + uy * xy + uz * xz);
      const cx: number = uy * xz - uz * xy;
      const cy: number = uz * xx - ux * xz;
      const cz: number = ux * xy - uy * xx;
      return [
        along,
        nx * xx + ny * xy + nz * xz - along,
        -(nx * cx + ny * cy + nz * cz),
      ];
    };
  };
}
