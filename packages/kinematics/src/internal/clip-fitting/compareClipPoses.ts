import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";

import { quaternionAt } from "../frame-reading/quaternionAt";
import type { IClipBody } from "./IClipBody";

/** The greatest distance of a joint or a site, in metres, and the greatest turn of a link, in degrees, between two swept poses. */
export function compareClipPoses(
  one: IClipBody,
  other: IClipBody,
): { readonly distance: number; readonly angle: number } {
  const aLinks: Float64Array = one.links;
  const bLinks: Float64Array = other.links;
  let maxDistSq: number = 0;
  let maxChordSq: number = 0;
  let worstLink: number = -1;
  for (let link: number = 0; link < aLinks.length; link += 7) {
    const dx: number = aLinks[link]! - bLinks[link]!;
    const dy: number = aLinks[link + 1]! - bLinks[link + 1]!;
    const dz: number = aLinks[link + 2]! - bLinks[link + 2]!;
    const distSq: number = dx * dx + dy * dy + dz * dz;
    if (distSq > maxDistSq) maxDistSq = distSq;

    const ax: number = aLinks[link + 3]!;
    const ay: number = aLinks[link + 4]!;
    const az: number = aLinks[link + 5]!;
    const aw: number = aLinks[link + 6]!;
    const bx: number = bLinks[link + 3]!;
    const by: number = bLinks[link + 4]!;
    const bz: number = bLinks[link + 5]!;
    const bw: number = bLinks[link + 6]!;
    // Pick the sign matching the short arc so chord squared = 4 sin^2(theta/4)
    // is strictly monotone in angle with full precision down to 0.
    const dot: number = ax * bx + ay * by + az * bz + aw * bw;
    const sign: number = dot < 0 ? -1 : 1;
    const qx: number = ax - sign * bx;
    const qy: number = ay - sign * by;
    const qz: number = az - sign * bz;
    const qw: number = aw - sign * bw;
    const chordSq: number = qx * qx + qy * qy + qz * qz + qw * qw;
    if (chordSq > maxChordSq) {
      maxChordSq = chordSq;
      worstLink = link;
    }
  }
  const aSites: Float64Array = one.sites;
  const bSites: Float64Array = other.sites;
  for (let site: number = 0; site < aSites.length; site += 3) {
    const dx: number = aSites[site]! - bSites[site]!;
    const dy: number = aSites[site + 1]! - bSites[site + 1]!;
    const dz: number = aSites[site + 2]! - bSites[site + 2]!;
    const distSq: number = dx * dx + dy * dy + dz * dz;
    if (distSq > maxDistSq) maxDistSq = distSq;
  }
  const angle: number = worstLink < 0
    ? 0
    : AutoMovieGeometryMath.degrees(
        AutoMovieGeometryQuaternion.angle(
          quaternionAt(aLinks, worstLink + 3),
          quaternionAt(bLinks, worstLink + 3),
        ),
      );
  return { distance: Math.sqrt(maxDistSq), angle };
}
