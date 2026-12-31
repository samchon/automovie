import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { perpendicularFrame } from "../rigid-transforms/perpendicularFrame";
import { dot, subtract } from "../vectors/vector3";

/**
 * Bound how far the level sections of a closed room differ over any span of heights.
 *
 * The section at a height closes what lies below it, so its area and its first and second moments
 * along the plane follow from the faces below. Between two neighbouring heights of corners each is a
 * polynomial of at most the fourth degree. A center and a second moment per area lie in the hull of
 * the ratios of its Bernstein coefficients, which bounds them at every height and reads no samples.
 *
 * The room must not cross itself. Heights closer than the rounding of the corners are one height.
 *
 * @param triangles Nine numbers for each face, outward, metres. Level faces at the top may be absent.
 * @param normal Unit normal of the sections, up.
 * @param middle Point from which second moments count, metres.
 * @param reach Greatest distance of a corner from that point, metres.
 * @returns Takes two rising heights along the normal through the origin of the corners.
 */
export function prepareSectionTravel(
  triangles: Float64Array,
  normal: IAutoMovieVector3,
  middle: IAutoMovieVector3,
  reach: number,
): (from: number, to: number) => {
  /** Greatest distance between the centers of two sections, metres. */
  readonly center: number;

  /** Greatest change of the second moment per area along any direction, square metres. */
  readonly second: number;
} {
  const { u, v } = perpendicularFrame(normal);
  const base: number = dot(normal, middle);
  const corners: number = triangles.length / 3;
  const [heights, us, vs]: readonly Float64Array[] = Array.from({ length: 3 }, () => new Float64Array(corners));
  for (let i: number = 0; i < corners; ++i) {
    const point: IAutoMovieVector3 = subtract(
      { x: triangles[3 * i]!, y: triangles[3 * i + 1]!, z: triangles[3 * i + 2]! }, middle,
    );
    heights![i] = dot(normal, point);
    us![i] = dot(u, point);
    vs![i] = dot(v, point);
  }
  const levels: number[] = [];
  for (const height of Float64Array.from(heights!).sort())
    if (levels.length === 0 || height - levels.at(-1)! > weldDistance(reach)) levels.push(height);

  // Five coefficients of each quantity between a level and the next one, and what is whole above a level.
  const slabs: Float64Array = new Float64Array(ROW * levels.length);
  const whole: Float64Array = new Float64Array(QUANTITIES * levels.length);
  const terms: Float64Array = new Float64Array(QUANTITIES * SHAPES);
  const shapes: Float64Array = new Float64Array(SHAPES * ORDER);
  let shown: number = 0;
  for (let i: number = 0; i < corners; i += 3) {
    const area: number = ((us![i + 1]! - us![i]!) * (vs![i + 2]! - vs![i]!) -
      (us![i + 2]! - us![i]!) * (vs![i + 1]! - vs![i]!)) / 2;
    if (area === 0) continue;
    shown += Math.abs(area);
    const [a, b, c]: readonly (readonly [number, number])[] = [i, i + 1, i + 2]
      .map((corner): [number, number] => [corner, levelOf(heights![corner]!)])
      .sort(([, one], [, other]) => one - other);
    // The part below the middle corner grows from the lowest one. Above it the whole face lies
    // below the height except a part that shrinks into the highest corner.
    fan(-area, a!, b!, c!);
    for (let q: number = 0; q < QUANTITIES; ++q)
      for (let s: number = 0; s < SHAPES; ++s)
        whole[QUANTITIES * b![1] + q]! -= area * terms[SHAPES * q + s]!;
    fan(area, c!, b!, a!);
  }
  for (let level: number = 0; level < levels.length; ++level)
    for (let q: number = 0; q < QUANTITIES; ++q) {
      if (level > 0) whole[QUANTITIES * level + q]! += whole[QUANTITIES * (level - 1) + q]!;
      for (let k: number = 0; k < ORDER; ++k)
        slabs[ROW * level + ORDER * q + k]! += whole[QUANTITIES * level + q]!;
    }
  const none: number = weldDistance(shown);

  return (from, to) => {
    const [low, high]: readonly [number, number] = [from - base, to - base];
    const least: number[] = Array.from({ length: QUANTITIES - 1 }, () => Infinity);
    const most: number[] = Array.from({ length: QUANTITIES - 1 }, () => -Infinity);
    let known: boolean = true;
    const part: Float64Array = new Float64Array(ROW);
    for (let level: number = levelOf(low); level + 1 < levels.length && levels[level]! < high; ++level) {
      const [bottom, top]: readonly [number, number] = [levels[level]!, levels[level + 1]!];
      if (top <= low) continue;
      const start: number = Math.max(0, (low - bottom) / (top - bottom));
      const end: number = Math.min(1, (high - bottom) / (top - bottom));
      for (let q: number = 0; q < QUANTITIES; ++q) restrict(ROW * level + ORDER * q, start, end, part, ORDER * q);
      for (let k: number = 0; k < ORDER; ++k) {
        const area: number = part[k]!;
        for (let q: number = 1; q < QUANTITIES; ++q) {
          const moment: number = part[ORDER * q + k]!;
          if (area > none) {
            least[q - 1] = Math.min(least[q - 1]!, moment / area);
            most[q - 1] = Math.max(most[q - 1]!, moment / area);
          } else if (area < -none || Math.abs(moment) > none * (q < 3 ? reach : reach * reach))
            // The area dips towards nothing here, so its coefficients bound no ratio.
            known = false;
        }
      }
    }
    // Every section lies in the room, whatever the coefficients tell.
    if (!known) return { center: 2 * reach, second: reach * reach };
    if (least[0] === Infinity) return { center: 0, second: 0 };
    const wide = (q: number): number => most[q]! - least[q]!;
    const far = (q: number): number => Math.max(Math.abs(least[q]!), Math.abs(most[q]!));
    const center: number = Math.min(2 * reach, hypotBinary64(wide(0), wide(1)));
    const [under, over]: readonly [number, number] = [Math.max(low, levels[0]!), Math.min(high, levels.at(-1)!)];
    const [rise, up]: readonly [number, number] = [over - under, Math.max(Math.abs(under), Math.abs(over))];
    const down: number = under < 0 && over > 0 ? 0 : Math.min(Math.abs(under), Math.abs(over));
    // The products of a height and a place along the plane change with either of them.
    const mixed: number = up * center + rise * hypotBinary64(far(0), far(1));
    // The norm of the change of a symmetric matrix bounds the change along every direction.
    const block: number = hypotBinary64(wide(2), Math.SQRT2 * wide(3), wide(4));
    return {
      center,
      second: Math.min(reach * reach, hypotBinary64(block, Math.SQRT2 * mixed, up * up - down * down)),
    };
  };

  /** The last level that is not above a height, or the first one. */
  function levelOf(height: number): number {
    let [low, high]: [number, number] = [0, levels.length - 1];
    while (low < high) {
      const half: number = Math.ceil((low + high) / 2);
      if (levels[half]! <= height) low = half;
      else high = half - 1;
    }
    return low;
  }

  /**
   * Add the part of a face between its `apex` and a height, for heights from the apex to the `near`
   * corner. Its other corners lie on the two edges from the apex, at shares `a` and `b` of them, so
   * each quantity is a sum of `ab`, `aab`, `abb`, `aaab`, `abbb` and `aabb`.
   */
  function fan(
    area: number, [apex, own]: readonly [number, number],
    [near, first]: readonly [number, number], [far, last]: readonly [number, number],
  ): void {
    const [pu, pv]: readonly [number, number] = [us![apex]!, vs![apex]!];
    const [eu, ev]: readonly [number, number] = [us![near]! - pu, vs![near]! - pv];
    const [fu, fv]: readonly [number, number] = [us![far]! - pu, vs![far]! - pv];
    terms.set([1, 0, 0, 0, 0, 0], 0);
    terms.set([pu, eu / 3, fu / 3, 0, 0, 0], SHAPES);
    terms.set([pv, ev / 3, fv / 3, 0, 0, 0], 2 * SHAPES);
    terms.set([pu * pu, 2 * pu * eu / 3, 2 * pu * fu / 3, eu * eu / 6, fu * fu / 6, eu * fu / 6], 3 * SHAPES);
    terms.set([pu * pv, (pu * ev + eu * pv) / 3, (pu * fv + fu * pv) / 3,
      eu * ev / 6, fu * fv / 6, (eu * fv + fu * ev) / 12], 4 * SHAPES);
    terms.set([pv * pv, 2 * pv * ev / 3, 2 * pv * fv / 3, ev * ev / 6, fv * fv / 6, ev * fv / 6], 5 * SHAPES);
    const [zero, one, two]: readonly [number, number, number] = [levels[own]!, levels[first]!, levels[last]!];
    for (let level: number = Math.min(own, first); level < Math.max(own, first); ++level) {
      const [bottom, top]: readonly [number, number] = [levels[level]!, levels[level + 1]!];
      const a: IEnds = [(bottom - zero) / (one - zero), (top - zero) / (one - zero)];
      const b: IEnds = [(bottom - zero) / (two - zero), (top - zero) / (two - zero)];
      for (const [s, factors] of [
        [a, b, UNIT, UNIT], [a, a, b, UNIT], [a, b, b, UNIT], [a, a, a, b], [a, b, b, b], [a, a, b, b],
      ].entries()) multiply(factors, s * ORDER);
      for (let q: number = 0; q < QUANTITIES; ++q)
        for (let s: number = 0; s < SHAPES; ++s) {
          const term: number = area * terms[SHAPES * q + s]!;
          if (term === 0) continue;
          for (let k: number = 0; k < ORDER; ++k)
            slabs[ROW * level + ORDER * q + k]! += term * shapes[ORDER * s + k]!;
        }
    }
  }

  /** Write the Bernstein coefficients of a product of linear functions that are given by their two ends. */
  function multiply(factors: readonly IEnds[], at: number): void {
    shapes.fill(0, at, at + ORDER);
    shapes[at] = 1;
    for (const [degree, [bottom, top]] of factors.entries())
      for (let k: number = degree + 1; k >= 0; --k)
        shapes[at + k] = ((degree + 1 - k) * shapes[at + k]! * bottom +
          (k > 0 ? k * shapes[at + k - 1]! * top : 0)) / (degree + 1);
  }

  /** Write the coefficients of one quantity over a part of its slab, by repeated interpolation. */
  function restrict(at: number, start: number, end: number, into: Float64Array, to: number): void {
    for (let k: number = 0; k < ORDER; ++k) {
      const row: number[] = Array.from(slabs.subarray(at, at + ORDER));
      for (let step: number = 1; step < ORDER; ++step) {
        const share: number = step <= k ? end : start;
        for (let i: number = 0; i + step < ORDER; ++i) row[i] = (1 - share) * row[i]! + share * row[i + 1]!;
      }
      into[to + k] = row[0]!;
    }
  }
}

/** Values of a linear function at the bottom and the top of a slab. */
type IEnds = readonly [number, number];

const UNIT: IEnds = [1, 1];

/** Area, two first and three second moments of a section. */
const QUANTITIES: number = 6;

/** Products of the two shares that the quantities are sums of. */
const SHAPES: number = 6;

/** Coefficients of a polynomial of the fourth degree. */
const ORDER: number = 5;

/** Numbers between two levels. */
const ROW: number = QUANTITIES * ORDER;
