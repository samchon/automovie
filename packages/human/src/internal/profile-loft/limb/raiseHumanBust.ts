import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanMound } from "./IHumanMound";
import { moundHumanBreast } from "./moundHumanBreast";

/**
 * Add both projections in drawing order to a radius of the rib cage.
 *
 * Towards the median a breast ends at the edge of the breastbone, so the skin over the bone lies on the ribs and carries neither
 * of the two. Bases as wide there as to the side would overlap on the median and raise a third crest between both points.
 */
export function raiseHumanBust(
  radius: number,
  mound: IHumanMound,
  direction: number,
  off: number,
): number {
  const inner: number = Math.min(
    mound.half,
    Math.max(CLOSEST * mound.half, 90 - STERNUM - mound.direction),
  );
  radius +=
    mound.height * moundHumanBreast(mound, AutoMovieGeometryMath.shortestDegrees(direction - mound.direction), off, inner);
  radius +=
    mound.height * moundHumanBreast(mound, AutoMovieGeometryMath.shortestDegrees(180 - mound.direction - direction), off, inner);
  return radius;
}

/**
 * Degrees from the median to the edge of the breastbone.
 *
 * Source: the gland reaches from the lateral border of the sternum to the midaxillary line (https://www.ncbi.nlm.nih.gov/books/NBK547666/).
 * ESTIMATE: half the breastbone is 17 mm broad where the skin lies some 120 mm before the middle of the chest of an average woman.
 */
const STERNUM: number = 8;
/** ESTIMATE: breasts whose points stand closer than that allows meet over the bone and keep this share of the half width at least, or they would come to a ridge. */
const CLOSEST: number = 0.5;
