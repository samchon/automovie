import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { clipPlaceAt } from "./clipPlaceAt";
import { clipTurnAt } from "./clipTurnAt";
import { placeRigSite } from "./placeRigSite";

/** The greatest distance of a joint or a site, in metres, and the greatest turn of a link, in degrees, between two swept poses. */
export function compareClipPoses(
  rig: IAutoMovieResolvedRig,
  one: Float64Array,
  other: Float64Array,
): { readonly distance: number; readonly angle: number } {
  let distance: number = 0;
  let angle: number = 0;
  rig.links.forEach((_, link) => {
    distance = Math.max(distance, V.distance(clipPlaceAt(one, 7 * link), clipPlaceAt(other, 7 * link)));
    angle = Math.max(angle, M.degrees(Q.angle(clipTurnAt(one, 7 * link + 3), clipTurnAt(other, 7 * link + 3))));
  });
  rig.sites.forEach(({ link }, site) => {
    if (link >= 0)
      distance = Math.max(distance, V.distance(placeRigSite(rig, one, site).position, placeRigSite(rig, other, site).position));
  });
  return { distance, angle };
}
