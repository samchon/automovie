import { AutoMovieEngineSolidVector } from "@automovie/engine";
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
  const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    p,
    globe.centre,
  );
  return humanEyeGlobeAnterior(
    Math.hypot(
      AutoMovieEngineSolidVector.dot(d, globe.lateral),
      AutoMovieEngineSolidVector.dot(d, globe.up),
    ),
  );
}
