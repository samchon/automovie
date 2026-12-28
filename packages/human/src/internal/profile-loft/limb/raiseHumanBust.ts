import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanMound } from "./IHumanMound";
import { moundHumanBreast } from "./moundHumanBreast";

/**
 * Add both projections in drawing order to a radius of the rib cage.
 *
 * Towards the median a breast has run out on the middle of the breastbone, so neither crosses to the other side. Bases as wide there as to
 * the side would overlap on the median and raise a third crest between both points.
 *
 * Source: the gland itself reaches only to the lateral border of the sternum (https://www.ncbi.nlm.nih.gov/books/NBK547666/). ESTIMATE: the
 * skin and the fat over it wane on the half breastbone. A base that ended at the border drew an upright edge there.
 */
export function raiseHumanBust(
  radius: number,
  mound: IHumanMound,
  direction: number,
  off: number,
): number {
  const inner: number = Math.min(
    mound.half,
    Math.max(CLOSEST * mound.half, 90 - mound.direction),
  );
  radius +=
    mound.height * moundHumanBreast(mound, AutoMovieGeometryMath.shortestDegrees(direction - mound.direction), off, inner);
  radius +=
    mound.height * moundHumanBreast(mound, AutoMovieGeometryMath.shortestDegrees(180 - mound.direction - direction), off, inner);
  return radius;
}

/** ESTIMATE: breasts whose points stand closer than that allows meet over the bone and keep this share of the half width at least, or they would come to a ridge. */
const CLOSEST: number = 0.5;
