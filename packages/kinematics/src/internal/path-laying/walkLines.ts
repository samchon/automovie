import { AutoMovieGeometryMath } from "@automovie/geometry";

import { GAUSS_LEGENDRE_10 } from "../motion-path/geometry/GAUSS_LEGENDRE_10";
import type { ILine } from "./ILine";
import type { IRouteSpot } from "./IRouteSpot";

/** Turn within which the sum over ten places is exact to rounding, radians. */
const EXACT_TURN = 0.5;

/** Share of the whole walk below which two places are one. */
const ROUNDING = 1e-9;

/**
 * Walk over a ground along bends and slopes that are linear in the metres.
 *
 * The place is the integral of the direction, summed over ten places of each interval.
 *
 * @param start Where the walk begins, at 0 metres of the lines.
 * @param bends The bend to the left for each stretch, one over metres.
 * @param slopes The slope for each stretch, over the same metres.
 * @param error Greatest distance between the walk and the spline through its places.
 * @returns The begin and every place at which a spline needs a knot.
 */
export function walkLines(
  start: IRouteSpot,
  bends: readonly ILine[],
  slopes: readonly ILine[],
  error: number,
): readonly IRouteSpot[] {
  const spots: IRouteSpot[] = [start];
  const whole: number = bends.at(-1)!.to;
  const cuts: number[] = [];
  for (const cut of [...bends, ...slopes].map(({ from }) => from).sort((a, b) => a - b))
    if ((cuts.length === 0 || cut - cuts.at(-1)! > ROUNDING * whole) && whole - cut > ROUNDING * whole) cuts.push(cut);
  cuts.push(whole);
  let [bend, slope] = [0, 0];
  for (let cut: number = 1; cut < cuts.length; ++cut) {
    const [from, to] = [cuts[cut - 1]!, cuts[cut]!];
    const middle: number = (from + to) / 2;
    while (bends[bend]!.to < middle) ++bend;
    while (slopes[slope]!.to < middle) ++slope;
    const read = ({ from: a, to: b, begin, end }: ILine, at: number): number => begin + ((end - begin) * (at - a)) / (b - a);
    const [first, last] = [read(bends[bend]!, from), read(bends[bend]!, to)];
    const rate: number = (last - first) / (to - from);
    const steepest: number = Math.max(Math.abs(first), Math.abs(last));
    // The error of a cubic spline is at most 5/384 of the fourth power of its interval times
    // the greatest fourth derivative, and that of a way over its metres follows from the bend.
    const fourth: number = steepest ** 3 + 3 * steepest * Math.abs(rate);
    const interval: number = fourth === 0 ? Infinity : ((384 * error) / (5 * fourth)) ** 0.25;
    const count: number = Math.max(1, Math.ceil((to - from) / interval), Math.ceil((steepest * (to - from)) / EXACT_TURN));
    const begin: IRouteSpot = spots.at(-1)!;
    const angle = (ahead: number): number => begin.angle + ahead * (first + (ahead * rate) / 2);
    let [x, z] = [begin.x, begin.z];
    for (let part: number = 1; part <= count; ++part) {
      const [near, far] = [((to - from) * (part - 1)) / count, ((to - from) * part) / count];
      for (const [node, weight] of GAUSS_LEGENDRE_10) {
        const at: number = angle((near + far + (far - near) * node) / 2);
        x += ((far - near) / 2) * weight * AutoMovieGeometryMath.sin(at);
        z += ((far - near) / 2) * weight * AutoMovieGeometryMath.cos(at);
      }
      const [low, high] = [read(slopes[slope]!, from), read(slopes[slope]!, from + far)];
      spots.push({
        ground: start.ground + (part === count ? to : from + far), x, z,
        y: begin.y + (far * (low + high)) / 2, angle: angle(far), slope: high,
      });
    }
  }
  return spots;
}
