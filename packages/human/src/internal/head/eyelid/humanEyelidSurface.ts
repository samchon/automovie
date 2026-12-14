import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyelid,
} from "@automovie/interface";

import { humanEyeGlobeAnterior } from "../eye-globe/humanEyeGlobeAnterior";

/**
 * Depth of the globe's anterior surface along `forward` at the projection
 * of a point, relative to the globe centre; null beyond its silhouette.
 *
 * @param globe Globe frame
 * @param p Point in mm
 * @returns Depth in mm, or null where the projection misses the globe
 */
export function humanEyelidSurface(
  globe: IAutoMovieHumanEyelid.IGlobe,
  p: Readonly<AutoMovieVector3Tuple>,
): number | null {
  const d: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
    p,
    globe.centre,
  );
  return humanEyeGlobeAnterior(
    Math.hypot(
      AutoMovieCoreSolidVector.dot(d, globe.lateral),
      AutoMovieCoreSolidVector.dot(d, globe.up),
    ),
  );
}
