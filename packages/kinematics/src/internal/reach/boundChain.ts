import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import type { IReachChain } from "./IReachChain";
import type { ReachStep } from "./ReachStep";
import { boundLength } from "./boundLength";
import { boundPair } from "./boundPair";

/**
 * Bound the distance of both ends of a chain.
 *
 * Any three of its points obey the triangle inequality in every pose. So the distance of the
 * first point to the next one is bounded over the length between them, and once more over the
 * two lengths around the centre before, which read the range of the joint there.
 *
 * @reference [R. E. Moore, R. B. Kearfott and M. J. Cloud, Introduction to Interval Analysis (SIAM, 2009), Ch. 3](https://doi.org/10.1137/1.9780898717716): interval enclosure propagation across kinematic chain segments via triangle inequalities.
 */
export function boundChain(
  { from, to, steps, turn }: IReachChain,
): AutoMovieKinematicsReach.IReach {
  const { subtract, length } = AutoMovieGeometryVector3;
  const points: IReachPoint[] = [{ at: from, turns: [], slides: [] }];
  let slides: IReachPoint["slides"] = [];
  const size: number = steps.reduce(
    (sum: number, step): number => sum + (step.type === "slide" ? 0 : length(subtract(step.centre, from))),
    length(subtract(to, from)),
  );
  for (const step of steps) {
    const last: IReachPoint = points.at(-1)!;
    if (step.type === "slide") slides.push(step);
    else if (
      slides.length === 0 &&
      last.turns.length > 0 &&
      length(subtract(step.centre, last.at)) <= WIDENING * size
    )
      last.turns.push(step);
    else {
      points.push({ at: step.centre, turns: [step], slides });
      slides = [];
    }
  }
  points.push({ at: to, turns: [], slides });

  // Bounds of the distance from the first point to the one before and to the one before that.
  let [least, most] = [0, 0];
  let [leastBefore, mostBefore] = [0, 0];
  let lengths: number = 0;
  for (let index: number = 1; index < points.length; ++index) {
    const [before, here] = [points[index - 1]!, points[index]!];
    const single = boundLength(subtract(here.at, before.at), here.slides);
    if (single.most < Infinity) lengths += single.most;
    let [low, high] = [
      Math.max(0, single.least - most, least - single.most),
      most + single.most,
    ];
    if (index > 1 && here.slides.length === 0 && before.slides.length === 0) {
      const pair = boundPair(
        subtract(points[index - 2]!.at, before.at),
        subtract(here.at, before.at),
        before.turns,
      );
      low = Math.max(low, pair.least - mostBefore, leastBefore - pair.most);
      high = Math.min(high, mostBefore + pair.most);
    }
    [leastBefore, mostBefore, least, most] = [least, most, low, high];
  }
  return {
    least: Math.max(0, least - WIDENING * lengths),
    most: most + WIDENING * lengths,
    turn: Math.min(180, (turn * 180) / Math.PI),
  };
}

/** Share of all lengths by which the bounds are widened, about 4,000 roundings. */
const WIDENING: number = 1e-12;

/** One centre of turning with all turns about it, or one of both ends. */
interface IReachPoint {
  readonly at: IAutoMovieVector3;
  readonly turns: Exclude<ReachStep, { readonly type: "slide" }>[];
  /** Slides between the point before and this one. */
  readonly slides: Extract<ReachStep, { readonly type: "slide" }>[];
}
