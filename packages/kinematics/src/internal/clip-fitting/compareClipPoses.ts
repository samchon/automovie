import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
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
    distance = Math.max(distance, V.distance(vectorAt(one, 7 * link), vectorAt(other, 7 * link)));
    angle = Math.max(angle, M.degrees(Q.angle(quaternionAt(one, 7 * link + 3), quaternionAt(other, 7 * link + 3))));
  });
  rig.sites.forEach(({ link }, site) => {
    if (link >= 0)
      distance = Math.max(distance, V.distance(placeRigSite(rig, one, site).position, placeRigSite(rig, other, site).position));
  });
  return { distance, angle };
}
