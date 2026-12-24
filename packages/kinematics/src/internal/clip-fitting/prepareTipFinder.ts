import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieClipPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { vectorAt } from "../frame-reading/vectorAt";
import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipTip } from "./IClipTip";
import { findClipLink } from "./findClipLink";
import { findRigEnd } from "./findRigEnd";
import { fixRigSite } from "./fixRigSite";
import { listClipChain } from "./listClipChain";
import { placeClipSpot } from "./placeClipSpot";
import { placeRigSite } from "./placeRigSite";

/**
 * Tell where a mapped link leads: to the next mapped joints below it, else to the points
 * below it at which the map lets the body touch or arrive.
 *
 * @param frames The links of the rig in the compared pose.
 * @returns For a link of the recording and its partner, all places that they lead to.
 */
export function prepareTipFinder(
  { rig, map }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  compared: IClipFrame,
  frames: Float64Array,
): (source: number, target: number) => readonly IClipTip[] {
  const named = (id: string): number => rig.links.findIndex(
    (link) => link.id === id,
  );
  const joints = [
    ...map.pairs.map(({ from, to }) => ({ source: findClipLink(links, from), target: named(to) })),
    ...map.chains.map(({ from, to }) => ({ source: findClipLink(links, from[0]), target: named(to[0]) })),
  ];
  const point = (end: string, { link, at }: IAutoMovieClipPoint) => {
    const { site } = rig.ends[findRigEnd(rig, end)]!;
    const source: number = findClipLink(links, link);
    return {
      source,
      target: fixRigSite(rig, site).link,
      tip: {
        source: placeClipSpot(compared, { link: source, at }).position,
        target: placeRigSite(rig, frames, site).position,
      },
    };
  };
  const points = [
    ...map.contacts.map((contact) => point(contact.chain, contact.point)),
    ...map.ends.map(({ end, tip }) => point(end, tip)),
  ];
  const carries = (above: number, below: number): boolean => below >= above &&
    below <= rig.links[above]!.last;
  const follows = (above: number, below: number): boolean => listClipChain((
    link,
  ) => links[link]!.parent, above, below) !==
    null;

  return (source, target) => {
    const below = joints.filter((joint) =>
      joint.target !== target && carries(target, joint.target) && joint.source !== source && follows(source, joint.source));
    const nearest = below.filter(
      (joint) => !below.some((other) => other !== joint && carries(other.target, joint.target)),
    );
    if (nearest.length)
      return nearest.map((joint) => ({ source: vectorAt(compared.places, 3 * joint.source), target: vectorAt(frames, 7 * joint.target) }));
    const tips: IClipTip[] = [];
    for (const { tip, source: from, target: to } of points) {
      const same = (
        other: IAutoMovieVector3,
        own: IAutoMovieVector3,
      ): boolean => V.distance(other, own) <=
        CLIP_DEGENERATE * (V.length(other) +
        V.length(own));
      if (!carries(target, to) || !follows(source, from)) continue;
      if (
        !tips.some((other) => same(other.source, tip.source) && same(other.target, tip.target))
      )
        tips.push(tip);
    }
    return tips;
  };
}
