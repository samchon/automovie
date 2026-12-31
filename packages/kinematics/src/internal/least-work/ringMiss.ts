import { AutoMovieGeometryMath } from "@automovie/geometry";

import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { IRingChain } from "./IRingChain";
import { curveVariation } from "./curveVariation";
import { multiplyVariation } from "./multiplyVariation";
import { turnVariation } from "./turnVariation";

/** A closed ring at one end of a part. */
interface IRingEnd {
  /** Area between the movements of the end by one unit of each open coordinate, square metres. */
  readonly whole: number;

  /** Metres that the end goes by one unit of each. */
  readonly levers: readonly [number, number];
}

/**
 * Bound how far two cubics miss the open coordinates of a ring over a part at whose ends both are exact.
 *
 * Moved along the cubics, the two ways around the ring end apart by a gap. The gap and its rate are nothing at
 * both ends, so it is at most `d^4 / 384` times its fourth rate, which follows from the cubics alone. No rate of
 * the ring itself is needed.
 *
 * The gap is what the misses move the end by: the sum of both misses times their levers, each at some place
 * between the cubic and the ring. So both misses follow from the gap by the area between these levers. That area
 * is known at both ends, and it changes no faster than the levers do. The place between is no farther from the
 * cubic than the misses that are allowed. A miss begins at nothing and changes without a jump, so it cannot
 * pass what is allowed as long as the answer stays within it.
 *
 * @param open Numbers of both open coordinates.
 * @param read Gives the four coefficients of any coordinate over the part, of the open two those that are tested.
 * @param ends The ring at the begin and at the end of the part.
 * @param scales What one unit of each open coordinate counts.
 * @param most What the misses are allowed to be.
 * @returns Greatest length of both scaled misses, or `Infinity` where only a shorter part can have a bound. It
 *   holds where it is at most `most`.
 * @reference Birkhoff & Priver (1967), "Hermite interpolation errors for derivatives": the rest `d^4 / 384`.
 */
export function ringMiss(
  { radius, sides }: IRingChain,
  open: readonly [number, number],
  read: (coordinate: number) => Float64Array,
  ends: readonly [IRingEnd, IRingEnd],
  scales: ArrayLike<number>,
  seconds: number,
  most: number,
): number {
  /** Greatest rates of the levers of both open coordinates. */
  const drifts: [number, number] = [0, 0];
  let fourth: number = 0;
  for (const side of sides)
    fourth += (radius === null ? followPlane : followSphere)(side);
  // A gap whose fourth rate is nothing is a cubic, and that one is nothing throughout.
  if (fourth === 0) return 0;

  const [from, to]: readonly [IRingEnd, IRingEnd] = ends;
  const [a, b]: readonly number[] = drifts.map(
    (drift: number, slot: number): number => (from.levers[slot]! + to.levers[slot]! + seconds * drift) / 2,
  );
  // How far, and by which angle, the end moves between a cubic and the ring.
  const moves: number = (most / scales[0]!) * a! + (most / scales[1]!) * b!;
  let turns: number = 0;
  for (const { coordinate, turn } of sides.flat()) {
    const slot: number = open.indexOf(coordinate);
    if (slot >= 0) turns += (most / scales[slot]!) * Math.abs(turn);
  }
  const spread = (slot: 0 | 1): number => {
    const { turn, slide }: IRingChain.IJoint = sides.flat().find(({ coordinate }) => coordinate === open[slot])!;
    return Math.abs(turn) * moves + slide * turns;
  };
  const [aside, beside]: readonly [number, number] = [spread(0), spread(1)];
  const area: number = (from.whole + to.whole - seconds * (drifts[0] * b! + a! * drifts[1])) / 2 -
    (aside * b! + a! * beside + aside * beside);
  if (area <= 0) return Infinity;
  const gap: number = ((1 + BOUND_ROUNDING) * fourth * seconds * seconds * seconds * seconds) / 384;
  return (gap * AutoMovieGeometryMath.hypot(scales[0]! * (b! + beside), scales[1]! * (a! + aside))) / area;

  /** In a plane every length turns by the sum of all hinges before it, so opposite turns cancel. */
  function followPlane(side: readonly IRingChain.IJoint[]): number {
    const angle: Float64Array = new Float64Array(4);
    const turned: readonly Float64Array[] = side.map(({ coordinate, turn }): Float64Array => {
      if (turn !== 0)
        read(coordinate).forEach((one: number, order: number): void => {
          angle[order]! += turn * one;
        });
      return turnVariation(curveVariation({ coefficients: angle.slice(), seconds }, false));
    });
    const arm: Float64Array = new Float64Array(5);
    for (let index: number = side.length - 1; index >= 0; --index) {
      const { coordinate, still, turn, slide, reach }: IRingChain.IJoint = side[index]!;
      let added: Float64Array = turned[index]!;
      if (slide > 0) {
        const gone: Float64Array = read(coordinate).slice();
        gone[0]! -= still;
        added = multiplyVariation(added, curveVariation({ coefficients: gone, seconds }));
      }
      for (let order: number = 0; order < arm.length; ++order)
        arm[order]! += (slide > 0 ? slide : reach) * added[order]!;
      const slot: number = open.indexOf(coordinate);
      if (slot >= 0)
        drifts[slot] = slide > 0 ? slide * turned[index]![1]! : Math.abs(turn) * arm[1]!;
    }
    return arm[4]!;
  }

  /** On a sphere the axes differ, so the turns of a way add up. A lever is an axis across the direction of the end. */
  function followSphere(side: readonly IRingChain.IJoint[]): number {
    const angle: Float64Array = new Float64Array(5);
    const before: readonly number[] = side.map(({ coordinate, turn }): number => {
      const own: number = angle[1]!;
      curveVariation({ coefficients: read(coordinate), seconds }, false).forEach((rate: number, order: number): void => {
        angle[order]! += Math.abs(turn) * rate;
      });
      return own;
    });
    for (const [index, { coordinate, turn }] of side.entries()) {
      const slot: number = open.indexOf(coordinate);
      if (slot >= 0) drifts[slot] = Math.abs(turn) * radius! * (before[index]! + angle[1]!);
    }
    return radius! * turnVariation(angle)[4]!;
  }
}
