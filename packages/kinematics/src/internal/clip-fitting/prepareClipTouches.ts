import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipTouch } from "./IClipTouch";
import { clipChainRatio } from "./clipChainRatio";
import { findClipLink } from "./findClipLink";
import { findRigEnd } from "./findRigEnd";
import { fixRigSite } from "./fixRigSite";
import { measureRigChain } from "./measureRigChain";
import { measureSourceChain } from "./measureSourceChain";

/**
 * Number the touches of the map and compare the lengths of their chains in the compared pose.
 *
 * Where surfaces meet, a relation reads the second one after half a turn about its `+X`,
 * so both frames that touch are turned so here.
 *
 * @param frames The links of the rig in the compared pose.
 */
export function prepareClipTouches(
  { rig, map }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  compared: IClipFrame,
  frames: Float64Array,
): readonly (IClipTouch | string)[] {
  if (!map.contacts.length) return [];
  const endOf = findRigEnd(rig);
  const linkOf = findClipLink(links);
  return map.contacts.map((entry) => {
    const end: number = endOf(entry.chain);
    const { site } = rig.ends[end]!;
    const { link, transform } = fixRigSite(rig, site);
    const face = (
      { position, rotation }: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform => ({
      position,
      rotation: entry.meet === "surfaces"
        ? AutoMovieGeometryQuaternion.multiply(rotation, { x: 1, y: 0, z: 0, w: 0 })
        : rotation,
    });
    const point = {
      link: linkOf(entry.point.link),
      at: face(entry.point.at),
    };
    const ratio = clipChainRatio(
      measureRigChain(rig, frames, end),
      measureSourceChain(links, compared, linkOf(entry.carrier), point).length,
    );
    if (typeof ratio === "string") return ratio;
    return {
      entry,
      point,
      support: {
        link: linkOf(entry.support.link),
        at: entry.support.at,
      },
      siteIndex: site, endIndex: end,
      site: rig.sites[site]!.id,
      link,
      frame: face(transform),
      ratio,
    };
  });
}
