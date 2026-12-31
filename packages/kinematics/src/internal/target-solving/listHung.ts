import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { IHung } from "./IHung";
import { bearingLink } from "./bearingLink";

/**
 * List the bodies that have hung on a moving link until a second, each with the pose in which it hung there last.
 *
 * Such a hold leaves a direction open, so nothing gives the body its place at a second without a solve. What a bearer
 * only takes at this second stays where it is, because the bearer comes to it.
 *
 * @param near The movement at the second, for a hold of which no second is solved yet.
 * @param solved The seconds that are solved, of which the last one in the same hold counts.
 */
export function listHung(
  timed: ITimed,
  second: number,
  near: IAutoMovieResolvedPose,
  solved: readonly Pick<ISolvedKnot, "second" | "pose">[],
): readonly IHung[] {
  const { staging } = timed;
  const sections = rootSections(timed, true);
  const candidates: {
    readonly body: number;
    readonly start: number;
    readonly on: IHung["on"];
  }[] = [];
  for (let i: number = 0; i < sections.length; ++i) {
    const section = sections[i]!;
    const { body, interval: { start, end } } = section;
    if (start >= second || second > end) continue;
    const on: IHung["on"] | null = bearingLink(staging, section);
    if (on !== null) candidates.push({ body, start, on });
  }
  if (candidates.length === 0) return [];

  // Pre-filter and sort solved knots descending once so each hanging body stops at its most recent
  // matching pose without rescanning older knots or allocating per-knot arrays.
  const prior: Pick<ISolvedKnot, "second" | "pose">[] = [];
  for (let i: number = 0; i < solved.length; ++i) {
    const one = solved[i]!;
    if (one.second < second) prior.push(one);
  }
  prior.sort((a, b) => b.second - a.second);

  const bodySets: (ReadonlySet<number> | undefined)[] = new Array(prior.length);
  const hasBoth = (index: number, a: number, b: number): boolean => {
    let set: ReadonlySet<number> | undefined = bodySets[index];
    if (set === undefined) {
      const bodies = prior[index]!.pose.bodies;
      if (bodies.length <= 2) {
        let sawA: boolean = false;
        let sawB: boolean = false;
        for (let k: number = 0; k < bodies.length; ++k) {
          const id: number = bodies[k]!.body;
          if (id === a) sawA = true;
          if (id === b) sawB = true;
        }
        return sawA && sawB;
      }
      const created: Set<number> = new Set();
      for (let k: number = 0; k < bodies.length; ++k) created.add(bodies[k]!.body);
      bodySets[index] = created;
      set = created;
    }
    return set.has(a) && set.has(b);
  };

  const result: IHung[] = [];
  for (let i: number = 0; i < candidates.length; ++i) {
    const { body, start, on } = candidates[i]!;
    let from: IAutoMovieResolvedPose = near;
    for (let k: number = 0; k < prior.length; ++k) {
      const one = prior[k]!;
      if (one.second < start) break;
      if (hasBoth(k, body, on.body)) {
        from = one.pose;
        break;
      }
    }
    result.push({ body, on, from });
  }
  return result;
}
