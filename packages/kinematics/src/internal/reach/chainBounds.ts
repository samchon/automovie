import type {
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { WORLD } from "../frame-moving/WORLD";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import type { ReachStep } from "./ReachStep";
import { extendReach } from "./extendReach";
import { readReachJoint } from "./readReachJoint";

/**
 * Greatest distances from one link origin to every other, with one rest
 * sweep. Walk outward from the chosen link, reversing the order and sense
 * of each joint traversed toward the rig root as in chainBetween.
 *
 * Only exactly coincident centres share a turn. Even a short link can
 * change the reachable distance by twice its length when it folds back.
 */
export function chainBounds(
  rig: IAutoMovieResolvedRig,
  from: number,
): Float64Array {
  const values = Float64Array.from(rig.coordinates, ({ rest }) => rest);
  const swept = sweepFrames(
    rig,
    {
      body: 0,
      root: WORLD.at,
      values,
      rates: null,
      velocity: null,
    },
    null,
    false,
  );
  const points = rig.links.map(
    (_, i): IAutoMovieVector3 => ({
      x: swept.frames[7 * i]! + 0,
      y: swept.frames[7 * i + 1]! + 0,
      z: swept.frames[7 * i + 2]! + 0,
    }),
  );
  const start = points[from]!;
  const adjacent = rig.links.map((): number[] => []);
  const joints = rig.links.map(({ parent }, link) => {
    if (link === 0) return [];
    adjacent[parent]!.push(link);
    adjacent[link]!.push(parent);
    return readReachJoint(rig, link, swept, values, null).steps;
  });
  const result = new Float64Array(points.length);
  const queue: IPath[] = [
    {
      link: from,
      prior: -1,
      end: extendReach.begin(start),
      slides: [],
    },
  ];
  for (let i = 0; i < queue.length; ++i) {
    const prior = queue[i]!;
    for (const link of adjacent[prior.link]!) {
      if (link === prior.prior) continue;
      const steps = rig.links[prior.link]!.parent === link
        ? joints[prior.link]!.slice().reverse().map((one): ReachStep =>
            one.type === "swing"
              ? one
              : { ...one, least: -one.most, most: -one.least },
          )
        : joints[link]!;
      let { end } = prior;
      let slides = prior.slides.slice();
      for (const step of steps) {
        if (step.type === "slide") {
          slides.push(step);
          continue;
        }
        if (slides.length === 0 && end.turns.length !== 0) {
          if (
            step.centre.x === end.at.x &&
            step.centre.y === end.at.y &&
            step.centre.z === end.at.z
          ) {
            end = { ...end, turns: [...end.turns, step] };
            continue;
          }
        }
        end = extendReach(end, step.centre, slides, [step]);
        slides = [];
      }
      queue.push({ link, prior: prior.link, end, slides });
      const bound = extendReach(end, points[link]!, slides, []);
      result[link] = bound.most + extendReach.WIDENING * bound.length;
    }
  }
  return result;
}

interface IPath {
  readonly link: number;
  readonly prior: number;
  readonly end: extendReach.IEnd;
  readonly slides: readonly Extract<ReachStep, { type: "slide" }>[];
}
