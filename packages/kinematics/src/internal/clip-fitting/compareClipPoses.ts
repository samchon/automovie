import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipBody } from "./IClipBody";

/** The greatest distance of a joint or a site, in metres, and the greatest turn of a link, in degrees, between two swept poses. */
export function compareClipPoses(
  one: IClipBody,
  other: IClipBody,
): { readonly distance: number; readonly angle: number } {
  let distance: number = 0;
  let angle: number = 0;
  for (let link: number = 0; link < one.links.length; link += 7) {
    distance =
      Math.max(distance, V.distance(vectorAt(one.links, link), vectorAt(other.links, link)));
    angle =
      Math.max(angle, M.degrees(Q.angle(quaternionAt(one.links, link + 3), quaternionAt(other.links, link + 3))));
  }
  for (let site: number = 0; site < one.sites.length; site += 3)
    distance =
      Math.max(distance, V.distance(vectorAt(one.sites, site), vectorAt(other.sites, site)));
  return { distance, angle };
}
