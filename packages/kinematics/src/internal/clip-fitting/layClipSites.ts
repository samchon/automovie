import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClipLayout } from "./IClipLayout";
import type { IClipTouch } from "./IClipTouch";

/**
 * Lay the sites that touch together into the plane that fits them best, with their true
 * distances in it.
 *
 * @param first Attitude of the first site seen from the support. It tells which side of
 *   the plane is up.
 */
export function layClipSites(
  touches: readonly IClipTouch[],
  first: IAutoMovieQuaternion,
): IClipLayout {
  const places: readonly IAutoMovieVector3[] = touches.map(
    ({ frame }) => frame.position,
  );
  const middle: IAutoMovieVector3 = V.mean(places);
  const arms: readonly IAutoMovieVector3[] = places.map((place) =>
    V.subtract(place, middle),
  );
  if (arms.every((arm) => V.length(arm) === 0))
    return { places: arms, bent: 0 };
  const columns: readonly (readonly number[])[] = AutoMovieGeometryMath.decomposeSingularMatrix(
    arms.map(({ x, y, z }) => [x, y, z]),
    {
      maxEntries: Math.max(9, 3 * arms.length),
      maxSweeps: 64,
      orthogonalityTolerance: 256 * Number.EPSILON,
    },
  ).rightColumns;
  const axis = (column: number): IAutoMovieVector3 => {
    const [x, y, z] = columns[column] as readonly [number, number, number];
    return V.normalize({ x, y, z });
  };
  const x: IAutoMovieVector3 = axis(0);
  // The link seen from the support: the site's attitude without that of the site in the link.
  const link: IAutoMovieQuaternion = Q.multiply(
    first,
    Q.inverse(touches[0]!.frame.rotation),
  );
  const normal: IAutoMovieVector3 = axis(2);
  const y: IAutoMovieVector3 = Q.rotateVectorY(link, normal) < 0
    ? V.scale(normal, -1)
    : normal;
  const z: IAutoMovieVector3 = V.cross(x, y);
  return {
    places: arms.map((arm) => ({
      x: V.dot(arm, x),
      y: V.dot(arm, y),
      z: V.dot(arm, z),
    })),
    bent: Math.max(...arms.map((arm) => Math.abs(V.dot(arm, y)))),
  };
}
