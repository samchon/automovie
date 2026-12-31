import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftPlane } from "./ILoftPlane";

/** The place of a part that is reflected across a plane: p - 2 n (n (p - o)). */
export function reflectAcrossPlane({ point, normal }: ILoftPlane): ILoftFrame {
  const n: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(normal);
  if (!n) throw new RangeError("A plane needs a normal with a length.");
  const twice: number = 2 * AutoMovieGeometrySolidVector.dot(n, point);
  const nx: number = n[0];
  const ny: number = n[1];
  const nz: number = n[2];
  const tx: number = 2 * nx;
  const ty: number = 2 * ny;
  const tz: number = 2 * nz;
  return {
    axes: [
      [1 - tx * nx, -ty * nx, -tz * nx],
      [-tx * ny, 1 - ty * ny, -tz * ny],
      [-tx * nz, -ty * nz, 1 - tz * nz],
    ],
    origin: [twice * nx, twice * ny, twice * nz],
  };
}
