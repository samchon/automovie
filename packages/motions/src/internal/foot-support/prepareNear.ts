import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Endpoint } from "./Endpoint";
import type { IRectangle } from "./IRectangle";

/**
 * Whether two placements of one rectangle keep its centre and four corners
 * within a planted foot's slip of each other.
 */
export function prepareNear(
  extent: Endpoint,
): (a: IRectangle, b: IRectangle) => boolean {
  const corners: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    ...[-extent.x, extent.x].flatMap((x: number): IAutoMovieVector3[] =>
      [-extent.z, extent.z].map((z: number): IAutoMovieVector3 => ({ x, y: 0, z })),
    ),
  ];
  return (a: IRectangle, b: IRectangle): boolean =>
    corners.every(
      (corner: IAutoMovieVector3): boolean =>
        AutoMovieCoreVector3.distance(
          AutoMovieCoreVector3.add(
            a.origin,
            AutoMovieCoreQuaternion.rotateVector(a.rotation, corner),
          ),
          AutoMovieCoreVector3.add(
            b.origin,
            AutoMovieCoreQuaternion.rotateVector(b.rotation, corner),
          ),
        ) <= AutoMovieCoreFilmTolerance.SLIP,
    );
}
