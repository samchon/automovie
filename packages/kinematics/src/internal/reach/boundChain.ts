import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import type { IReachChain } from "./IReachChain";
import type { ReachStep } from "./ReachStep";
import { extendReach } from "./extendReach";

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

  let end = extendReach.begin(from);
  for (let i = 1; i < points.length; ++i) {
    const point = points[i]!;
    end = extendReach(end, point.at, point.slides, point.turns);
  }
  const { least, most, length: lengths } = end;
  return {
    least: Math.max(0, least - WIDENING * lengths),
    most: most + WIDENING * lengths,
    turn: Math.min(180, (turn * 180) / Math.PI),
  };
}

/** Share of all lengths by which the bounds are widened, about 4,000 roundings. */
const WIDENING: number = extendReach.WIDENING;

/** One centre of turning with all turns about it, or one of both ends. */
interface IReachPoint {
  readonly at: IAutoMovieVector3;
  readonly turns: Exclude<ReachStep, { readonly type: "slide" }>[];
  /** Slides between the point before and this one. */
  readonly slides: Extract<ReachStep, { readonly type: "slide" }>[];
}
