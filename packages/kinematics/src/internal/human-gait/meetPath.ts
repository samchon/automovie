import {
  AutoMovieGeometryPolynomialRootsOperations as Roots,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitKnot } from "./IGaitKnot";

/**
 * Find where a straight walk first meets a moving place.
 *
 * A walk that leaves at `start` with speed `v` covers `v t`; the place's
 * distance from the start is a square root of a quadratic in time on each
 * stretch of its path. The walk keeps its usual speed when it meets the place
 * within the time given, and otherwise takes the least speed that does: the
 * minimum of distance over time, which each stretch gives in closed form.
 *
 * @param props.from Where the walk starts.
 * @param props.start The second it starts.
 * @param props.end The second by which it must have met the place.
 * @param props.speed The usual speed, metres per second.
 * @returns The second of the meeting and the speed that makes it.
 */
export function meetPath(props: {
  path: readonly IGaitKnot[];
  from: IAutoMovieVector3;
  start: number;
  end: number;
  speed: number;
}): { second: number; speed: number } {
  const { path, from, start, end, speed } = props;
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const stretches: readonly IStretch[] = [
    { start: -Infinity, end: path[0]!.second, position: path[0]!.position, velocity: still },
    ...path.slice(1).map((knot: IGaitKnot, k: number): IStretch => ({
      start: path[k]!.second, end: knot.second, position: path[k]!.position,
      velocity: V.scale(V.horizontal(V.subtract(knot.position, path[k]!.position)), 1 / (knot.second - path[k]!.second)),
    })),
    { start: path.at(-1)!.second, end: Infinity, position: path.at(-1)!.position, velocity: still },
  ];
  let least: { second: number; speed: number } = {
    second: end,
    speed: Infinity,
  };
  for (const stretch of stretches) {
    const low: number = Math.max(stretch.start, start), high: number = Math.min(stretch.end, end);
    if (low > high) continue;
    // The place's offset from the walk's start: a + u t, t from the departure.
    const base: number = stretch.velocity === still ? start : stretch.start;
    const a: IAutoMovieVector3 = V.addScaled(
      V.horizontal(V.subtract(stretch.position, from)),
      stretch.velocity,
      start - base,
    );
    const [aa, au, uu]: readonly number[] = [
      V.dot(a, a),
      V.dot(a, stretch.velocity),
      V.dot(stretch.velocity, stretch.velocity),
    ];
    const first: number = low - start, last: number = high - start;
    function reached(t: number): boolean {
      return aa! + 2 * au! * t + uu! * t * t <= speed * speed * t * t;
    }
    if (reached(first)) return { second: low, speed };
    const root: number | undefined = Roots.quadraticRoots(uu! - speed * speed, 2 * au!, aa!)
      .filter((t: number): boolean => t > first && t <= last).sort((
        x: number,
        y: number,
      ): number => x - y)[0];
    if (root !== undefined) return { second: start + root, speed };
    // |a / t + u| is least where 1 / t = -a u / a^2.
    const best: number = au! < 0
      ? Math.min(last, Math.max(first, -aa! / au!))
      : last;
    const needed: number = Math.sqrt(aa! + 2 * au! * best + uu! * best * best) /
      best;
    if (needed < least.speed) least = { second: start + best, speed: needed };
  }
  return least;
}

/** A stretch of a path at one velocity. */
interface IStretch {
  start: number;
  end: number;
  position: IAutoMovieVector3;
  velocity: IAutoMovieVector3;
}
