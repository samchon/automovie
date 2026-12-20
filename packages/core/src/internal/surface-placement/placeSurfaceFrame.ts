import { AutoMovieGeometrySurfacePlacementOperations } from "@automovie/geometry";
import type {
  IAutoMoviePreparedSurfaceFrame,
  IAutoMovieSurfaceFrame,
  IAutoMovieSweepFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { place } from "./place";

const normalizeSurfaceFrame = AutoMovieGeometrySurfacePlacementOperations.normalizeSurfaceFrame;

export function placeSurfaceFrame(
  prepared: IAutoMoviePreparedSurfaceFrame,
  target: IAutoMovieSurfaceFrame,
): [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] {
  const basis: IAutoMovieSweepFrame = normalizeSurfaceFrame(target);
  const points: IAutoMovieVector3[] = prepared.offsets.map(
    (point: Readonly<IAutoMovieVector3>): IAutoMovieVector3 => {
      const out: IAutoMovieVector3 = {
        x: place(basis.origin.x, [
          point.x * basis.x.x,
          point.y * basis.y.x,
          point.z * basis.normal.x,
        ]),
        y: place(basis.origin.y, [
          point.x * basis.x.y,
          point.y * basis.y.y,
          point.z * basis.normal.y,
        ]),
        z: place(basis.origin.z, [
          point.x * basis.x.z,
          point.y * basis.y.z,
          point.z * basis.normal.z,
        ]),
      };
      return out;
    },
  );
  return [points[0], points[1], points[2]];
}
