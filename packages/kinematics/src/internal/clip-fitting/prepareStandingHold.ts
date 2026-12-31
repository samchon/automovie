import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IClipKeys } from "./IClipKeys";
import type { IClipTouch } from "./IClipTouch";
import { followClipLeaders } from "./followClipLeaders";
import { joinClipNumbers } from "./joinClipNumbers";
import { joinClipPoses } from "./joinClipPoses";
import { orderClipLeaders } from "./orderClipLeaders";
import { prepareClipRoot } from "./prepareClipRoot";
import { sweepClipPose } from "./sweepClipPose";

/**
 * Place only the ancestor paths of standing sites. Split the paths at
 * branches and named sites, so an identical fraction of a shared path
 * has just one sweep. Until this reader is released, each shared path
 * retains one seven-number terminal transform per interval and fraction.
 * Later sites can revisit earlier intervals in any order.
 * Coordinates keep their admitted indices, including coupled leaders
 * outside the path. The scratch row is never part of a saved sample.
 */
export function prepareStandingHold(
  rig: IAutoMovieResolvedRig,
  touches: readonly IClipTouch[],
  { poses, rates }: Pick<IClipKeys, "poses" | "rates">,
  ordered = orderClipLeaders(rig),
): (link: number, index: number, duration: number, u: number) => Float64Array {
  const links = new Map<number, IAutoMovieResolvedRig["links"][number]>();
  const uses = new Map<number, number>();
  const ends = new Set<number>();
  const order: number[] = [];
  for (const { entry, link } of touches) {
    if (!entry.stands) continue;
    ends.add(link);
    uses.set(link, (uses.get(link) ?? 0) + 1);
    const path: number[] = [];
    for (let i = link; i >= 0 && !links.has(i);) {
      const row = rig.links[i]!;
      links.set(i, row);
      path.push(i);
      i = row.parent;
    }
    while (path.length) order.push(path.pop()!);
  }
  for (let k = order.length - 1; k >= 0; --k) {
    const i = order[k]!;
    const { parent } = links.get(i)!;
    if (parent < 0) continue;
    if (uses.has(parent)) ends.add(parent);
    uses.set(parent, (uses.get(parent) ?? 0) + uses.get(i)!);
  }

  const values = new Float64Array(rig.coordinates.length);
  const followers = new Map(ordered.map((entry, rank) => [entry.follower, { entry, rank }]));
  const segment = (link: number) => {
    const path: number[] = [];
    const coordinates = new Set<number>();
    let parent = link;
    while (parent > 0) {
      const row = links.get(parent)!;
      path.push(parent);
      for (let c = 0; c < row.count; ++c) coordinates.add(row.first + c);
      parent = row.parent;
      if (ends.has(parent)) break;
    }
    if (link === 0 || !ends.has(parent)) parent = -1;
    const compact = {
      ...rig,
      links: [links.get(0)!, ...path.reverse().map((id, i) => ({ ...links.get(id)!, parent: i }))],
    };
    const led = [];
    for (const coordinate of coordinates) {
      const found = followers.get(coordinate);
      if (!found) continue;
      led.push(found);
      for (const leader of found.entry.leaders) coordinates.add(leader);
    }
    return {
      parent, compact, selected: { values, indices: [...coordinates] },
      leaders: led.sort((a, b) => a.rank - b.rank).map(({ entry }) => entry),
      shared: uses.get(link)! > 1 ? new Map<number, Map<number, Float64Array>>() : undefined,
    };
  };
  const plans = new Map([...ends].map((link) => [link, segment(link)]));
  let current = -1;
  let curve: ReturnType<typeof prepareClipRoot> | undefined;
  return (link, index, duration, u) => {
    const first = plans.get(link)!;
    let root = first.shared?.get(index)?.get(u);
    if (root) return root;
    const pending = [first];
    for (let i = first.parent; i >= 0;) {
      const plan = plans.get(i)!;
      root = plan.shared?.get(index)?.get(u);
      if (root) break;
      pending.push(plan);
      i = plan.parent;
    }
    const left = poses[index]!;
    const right = poses[index + 1]!;
    const l = rates[index]!;
    const r = rates[index + 1]!;
    for (let plan = pending.pop(); plan; plan = pending.pop()) {
      const { compact, selected, leaders, shared } = plan;
      if (root) {
        joinClipNumbers(left.values, l.values, right.values, r.values, duration, duration * u, selected);
        followClipLeaders(rig, leaders, values);
      } else {
        if (!curve || current !== index) {
          curve = prepareClipRoot(left, l, right, r);
          current = index;
        }
        root = joinClipPoses(rig, leaders, left, l, right, r, duration, duration * u, selected, curve).root;
      }
      if (compact.links.length > 1) root = sweepClipPose(compact, { root, values }).slice(-7);
      if (shared) {
        let row = shared.get(index);
        if (!row) {
          row = new Map();
          shared.set(index, row);
        }
        row.set(u, root);
      }
    }
    return root!;
  };
}
