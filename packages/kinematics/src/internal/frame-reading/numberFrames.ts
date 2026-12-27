import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import { sameContent } from "./sameContent";

/**
 * Number equal frames alike within one immutable plan. A bucket only narrows
 * the search. The rule, its names, transforms and directions still have to match.
 * No number becomes part of a frame or its digest.
 */
export function numberFrames(): (frame: IAutoMovieResolvedFrame) => number {
  const known = new Map<IAutoMovieResolvedFrame, number>();
  const groups = new Map<string, IAutoMovieResolvedFrame[]>();
  let next = 0;
  return numberOf;

  function numberOf(frame: IAutoMovieResolvedFrame): number {
    const before = known.get(frame);
    if (before !== undefined) return before;
    const key = bucket(frame);
    const group = groups.get(key);
    const equal = group?.find((other) => sameContent(other, frame));
    const number = equal ? known.get(equal)! : next++;
    if (!equal) {
      if (group) group.push(frame);
      else groups.set(key, [frame]);
    }
    known.set(frame, number);
    return number;
  }

  function bucket(frame: IAutoMovieResolvedFrame): string {
    if (frame.type === "derived")
      return `${frame.rule.type}/${frame.moment}/${frame.bodies.join()}/${frame.statements.join()}/${frame.of.map(numberOf).join()}`;
    const { position: p, rotation: q } = frame.transform;
    return [frame.type, frame.body, frame.type === "fixed" ? frame.link : -1, frame.site,
      p.x, p.y, p.z, q.x, q.y, q.z, q.w].join();
  }
}
