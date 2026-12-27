import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieVector3 } from "@automovie/interface";

import { WORLD } from "../frame-moving/WORLD";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import type { ReachStep } from "./ReachStep";
import { boundChain } from "./boundChain";
import { extendReach } from "./extendReach";
import { readReachJoint } from "./readReachJoint";

/**
 * Greatest distances from one link origin to every other, with one rest
 * sweep. Walk outward from the chosen link, reversing the order and sense
 * of each joint traversed toward the rig root as in chainBetween.
 *
 * Two nearly coincident turning centres are grouped according to the size
 * of the complete chain, including its endpoint. For that ambiguous case,
 * keep the sweep but run the original grouping for each affected endpoint.
 */
export function chainBounds(rig: IAutoMovieResolvedRig, from: number): Float64Array {
  const values = Float64Array.from(rig.coordinates, ({ rest }) => rest);
  const swept = sweepFrames(rig, {
    body: 0, root: WORLD.at, values, rates: null, velocity: null,
  }, null, false);
  const points = rig.links.map((_, i): IAutoMovieVector3 => ({
    x: swept.frames[7 * i]! + 0, y: swept.frames[7 * i + 1]! + 0, z: swept.frames[7 * i + 2]! + 0,
  }));
  const start = points[from]!;
  const adjacent = rig.links.map((): number[] => []);
  let largest = 0;
  const joints = rig.links.map(({ parent }, link) => {
    largest = Math.max(largest, V.length(V.subtract(points[link]!, start)));
    if (link === 0) return [];
    adjacent[parent]!.push(link);
    adjacent[link]!.push(parent);
    const { steps } = readReachJoint(rig, link, swept, values, null);
    for (const step of steps)
      if (step.type !== "slide") largest = Math.max(largest, V.length(V.subtract(step.centre, start)));
    return steps;
  });
  // No chain has more centres than coordinates. The factor two rounds the
  // upper estimate outward even when a chain adds many positive distances.
  const close = 2 * (values.length + 1) * largest * extendReach.WIDENING;
  const result = new Float64Array(points.length);
  const queue: IPath[] = [{
    link: from, prior: null, steps: [], end: extendReach.begin(start), slides: [], ambiguous: false,
  }];
  for (let i = 0; i < queue.length; ++i) {
    const prior = queue[i]!;
    for (const link of adjacent[prior.link]!) {
      if (link === prior.prior?.link) continue;
      const steps = rig.links[prior.link]!.parent === link
        ? joints[prior.link]!.slice().reverse().map((one): ReachStep =>
            one.type === "swing" ? one : { ...one, least: -one.most, most: -one.least })
        : joints[link]!;
      let { end, ambiguous } = prior;
      let slides = prior.slides.slice();
      for (const step of steps) {
        if (step.type === "slide") {
          slides.push(step);
          continue;
        }
        if (slides.length === 0 && end.turns.length !== 0) {
          const gap = V.length(V.subtract(step.centre, end.at));
          if (gap === 0) {
            end = { ...end, turns: [...end.turns, step] };
            continue;
          }
          if (gap <= close) ambiguous = true;
        }
        end = extendReach(end, step.centre, slides, [step]);
        slides = [];
      }
      const next: IPath = { link, prior, steps, end, slides, ambiguous };
      queue.push(next);
      const to = points[link]!;
      if (ambiguous) {
        const path: IPath[] = [];
        for (let part: IPath | null = next; part !== null; part = part.prior) path.push(part);
        result[link] = boundChain({ from: start, to, steps: path.reverse().flatMap((p) => p.steps), turn: 0 }).most;
      } else {
        const bound = extendReach(end, to, slides, []);
        result[link] = bound.most + extendReach.WIDENING * bound.length;
      }
    }
  }
  return result;
}

interface IPath {
  readonly link: number;
  readonly prior: IPath | null;
  readonly steps: readonly ReachStep[];
  readonly end: extendReach.IEnd;
  readonly slides: readonly Extract<ReachStep, { type: "slide" }>[];
  readonly ambiguous: boolean;
}
