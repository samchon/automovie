import type { IAutoMovieVector3 } from "@automovie/interface";

import { FILM_REFINEMENT } from "../../film-tolerance/FILM_REFINEMENT";

export function naturalHingedSwivel(
  shoulder: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
  head: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const ax: number = wrist.x - shoulder.x;
  const ay: number = wrist.y - shoulder.y;
  const az: number = wrist.z - shoulder.z;
  const span: number = Math.sqrt(ax * ax + ay * ay + az * az);
  if (!(span > FILM_REFINEMENT)) return null;
  const nx: number = ax / span;
  const ny: number = ay / span;
  const nz: number = az / span;
  const fx: number = wrist.x - head.x;
  const fy: number = wrist.y - head.y;
  const fz: number = wrist.z - head.z;
  const along: number = fx * nx + fy * ny + fz * nz;
  const pole: IAutoMovieVector3 = {
    x: fx - along * nx,
    y: fy - along * ny,
    z: fz - along * nz,
  };
  return Math.sqrt(pole.x * pole.x + pole.y * pole.y + pole.z * pole.z) >
    FILM_REFINEMENT
    ? pole
    : null;
}
