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
import { findRigEnd } from "./findRigEnd";
import { fixRigSite } from "./fixRigSite";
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
  const targets = new Map(rig.links.map(({ id }, index) => [id, index]));
  const sources = new Map(links.map(({ id }, index) => [id, index]));
  const named = (id: string): number => targets.get(id)!;
  const joints = [
    ...map.pairs.map(({ from, to }) => ({ source: sources.get(from)!, target: named(to) })),
    ...map.chains.map(({ from, to }) => ({ source: sources.get(from[0])!, target: named(to[0]) })),
  ];
  const endOf = findRigEnd(rig);
  const point = (end: string, { link, at }: IAutoMovieClipPoint) => {
    const { site } = rig.ends[endOf(end)]!;
    const source: number = link === null ? -1 : (sources.get(link) ?? -1);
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
  // The recording is parent-first but need not be in tree order.
  const children = Array.from({ length: links.length + 1 }, (): number[] => []);
  for (const [index, { parent }] of links.entries())
    children[parent + 1]!.push(index);
  const begin = new Int32Array(links.length);
  const end = new Int32Array(links.length);
  const stack = children[0]!;
  let order = 0;
  while (stack.length) {
    const at = stack.pop()!;
    if (at < 0) end[~at] = order;
    else {
      begin[at] = order++;
      stack.push(~at);
      for (const child of children[at + 1]!) stack.push(child);
    }
  }
  const follows = (above: number, below: number): boolean =>
    begin[above]! <= begin[below]! && begin[below]! < end[above]!;
  const ordered = joints.slice().sort((a, b) => a.target - b.target);

  return (source, target) => {
    const chosen = new Set<number>();
    let last = target;
    for (const joint of ordered) {
      if (
        joint.target <= last ||
        !carries(target, joint.target) ||
        joint.source === source ||
        !follows(source, joint.source)
      )
        continue;
      chosen.add(joint.target);
      last = rig.links[joint.target]!.last;
    }
    const nearest = joints.filter((joint) => chosen.has(joint.target));
    if (nearest.length)
      return nearest.map((joint) => ({ source: vectorAt(compared.places, 3 * joint.source), target: vectorAt(frames, 7 * joint.target) }));
    const tips: IClipTip[] = [];
    const origin = vectorAt(compared.places, 3 * source);
    const pivot = vectorAt(frames, 7 * target);
    for (const { tip, source: from, target: to } of points) {
      const same = (
        other: IAutoMovieVector3,
        own: IAutoMovieVector3,
        base: IAutoMovieVector3,
      ): boolean => V.distance(other, own) <=
        CLIP_DEGENERATE * (V.distance(other, base) + V.distance(own, base));
      if (!carries(target, to) || !follows(source, from)) continue;
      if (
        !tips.some((other) => same(other.source, tip.source, origin) && same(other.target, tip.target, pivot))
      )
        tips.push(tip);
    }
    return tips;
  };
}
