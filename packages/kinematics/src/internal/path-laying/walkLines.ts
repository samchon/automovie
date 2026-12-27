import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import { GAUSS_LEGENDRE_10 } from "../motion-path/geometry/GAUSS_LEGENDRE_10";
import type { ILine } from "./ILine";
import type { IRouteSpot } from "./IRouteSpot";

/**
 * Walk over a ground along bends and slopes that are cubics of the metres.
 *
 * The angle and the height are integrals in closed form. Straight stretches (`steepest === 0`)
 * integrate the constant heading in closed form with one combined sine/cosine reduction.
 * Curved stretches integrate the unit heading over ten Gauss-Legendre nodes per sub-interval
 * using combined sine/cosine reductions.
 *
 * @param start Where the walk begins, at 0 metres of the lines.
 * @param bends The bend to the left for each stretch, one over metres.
 * @param slopes The slope for each stretch, over the same metres.
 * @param error Greatest distance between the walk and the spline through its places.
 * @returns The begin and every place at which a spline needs a knot.
 *
 * @reference [M. Abramowitz and I. A. Stegun, Handbook of Mathematical Functions (NBS, 1964), §25.4.29]: 10-point Gauss-Legendre quadrature integrating unit heading along arc length.
 */
export function walkLines(
  start: IRouteSpot,
  bends: readonly ILine[],
  slopes: readonly ILine[],
  error: number,
): readonly IRouteSpot[] {
  const { cubicRange, cubicValue, restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const { writeSineCosine } = AutoMovieGeometryBinary64Operations;
  const spots: IRouteSpot[] = [start];
  const whole: number = bends.at(-1)!.to;
  const cuts: number[] = [];
  for (
    const cut of
    [...bends, ...slopes].map(({ from }) => from).sort((a, b) => a - b)
  )
    if (cut !== cuts.at(-1) && cut < whole) cuts.push(cut);
  cuts.push(whole);
  const [bending, rising]: readonly [Float64Array, Float64Array] = [
    new Float64Array(4),
    new Float64Array(4),
  ];
  const trig: Float64Array = new Float64Array(2);
  let [bend, slope] = [0, 0];
  for (let cut: number = 1; cut < cuts.length; ++cut) {
    const [from, to] = [cuts[cut - 1]!, cuts[cut]!];
    const length: number = to - from;
    while (bend + 1 < bends.length && bends[bend]!.to <= from) ++bend;
    while (slope + 1 < slopes.length && slopes[slope]!.to <= from) ++slope;
    restartCubicPiece(
      bending,
      0,
      bends[bend]!.coefficients,
      0,
      from - bends[bend]!.from,
    );
    restartCubicPiece(
      rising,
      0,
      slopes[slope]!.coefficients,
      0,
      from - slopes[slope]!.from,
    );
    const greatest = (order: 0 | 1 | 2): number => {
      const { least, greatest: most } = cubicRange(
        bending,
        0,
        0,
        length,
        order,
      );
      return Math.max(-least, most);
    };
    const begin: IRouteSpot = spots.at(-1)!;
    const sum = ([a, b, c, d]: Float64Array, ahead: number): number => ahead *
      (a! +
      ahead * (b! / 2 +
      ahead * (c! / 3 +
      (ahead *
      d!) / 4)));
    const steepest: number = greatest(0);
    if (steepest === 0) {
      if (spots.length + 1 > 0xffff_ffff) return [];
      const ground: number = start.ground + to;
      if (ground <= begin.ground) return [];
      writeSineCosine(begin.angle, trig, 0);
      spots.push({
        ground,
        x: begin.x + length * trig[0]!,
        z: begin.z + length * trig[1]!,
        y: begin.y + sum(rising, length),
        angle: begin.angle,
        slope: cubicValue(rising, 0, length),
      });
      continue;
    }
    const change: number = greatest(1);
    const second: number = greatest(2);
    // The error of a cubic spline is at most 5/384 of the fourth power of its interval times
    // the greatest fourth derivative, and that of a way over its metres follows from the bend.
    const fourth: number = AutoMovieGeometryMath.pow(steepest, 3) +
      3 * steepest * change +
      second;
    const interval: number = fourth === 0
      ? Infinity
      : AutoMovieGeometryMath.pow((384 * error) / (5 * fourth), 0.25);
    const count: number = Math.max(
      1,
      Math.ceil(length / interval),
      Math.ceil((steepest * length) / EXACT_TURN),
    );
    // A JavaScript array can hold at most 2^32 - 1 entries.
    const fits = spots.length + count <= 0xffff_ffff;
    if (!fits) return [];
    let [x, z] = [begin.x, begin.z];
    for (let part: number = 1; part <= count; ++part) {
      const [near, far] = [
        (length * (part - 1)) / count,
        (length * part) / count,
      ];
      const halfStep: number = (far - near) / 2;
      const mid: number = (near + far) / 2;
      for (const [node, weight] of GAUSS_LEGENDRE_10) {
        const at: number = begin.angle + sum(bending, mid + halfStep * node);
        writeSineCosine(at, trig, 0);
        const scaled: number = halfStep * weight;
        x += scaled * trig[0]!;
        z += scaled * trig[1]!;
      }
      const ground = start.ground + (part === count ? to : from + far);
      if (ground > spots.at(-1)!.ground)
        spots.push({
          ground,
          x,
          z,
          y: begin.y + sum(rising, far),
          angle: begin.angle + sum(bending, far),
          slope: cubicValue(rising, 0, far),
        });
      else return [];
    }
  }
  return spots;
}

/** Turn within which the sum over ten places is exact to rounding, radians. */
const EXACT_TURN = 0.5;
