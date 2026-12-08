import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
        AutoMovieEngineVector3.distance(
          AutoMovieEngineVector3.add(
            a.origin,
            AutoMovieEngineQuaternion.rotateVector(a.rotation, corner),
          ),
          AutoMovieEngineVector3.add(
            b.origin,
            AutoMovieEngineQuaternion.rotateVector(b.rotation, corner),
          ),
        ) <= AutoMovieEngineFilmTolerance.SLIP,
    );
}
