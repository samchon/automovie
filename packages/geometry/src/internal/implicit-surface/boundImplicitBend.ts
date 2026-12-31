import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IBinaryMinHeap } from "../priority-queue/IBinaryMinHeap";
import { createBinaryMinHeap } from "../priority-queue/createBinaryMinHeap";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import { squareOf } from "../scalar-arithmetic/squareOf";

/**
 * Bound the second derivatives of a compact field over its whole box, in units of
 * the slope that the field has on its surface.
 *
 * Linear interpolation over a step of the width e misses the field by at most
 * e^2 / 8 of this bound times that slope, 15 / (16 r). The compact map is steepest
 * on the surface, so this is the error of a surface that is moved by e^2 / 8 of the
 * bound where the fitted distance rises by one metre per metre.
 *
 * Own: the box is split where its bound is the greatest, until a part is no wider
 * than the step which its bound asks for, or the splits run out. Every part that
 * is left has a lower bound than the last one, so the answer holds for the box in
 * both cases. Fewer splits give a greater bound, never a wrong one.
 *
 * @param deviation Greatest permitted error, metres. It sets the finest part.
 * @param least The answer where the field bends less.
 * @returns A bound of at least `least`, 1 / metres.
 */
export function boundImplicitBend(
  field: IAutoMovieImplicitRegion,
  deviation: number,
  least: number,
): number {
  // A field without a radius bends beyond every bound.
  if (least === Infinity) return least;
  const { bounds } = field;
  const parts: IBinaryMinHeap<IPart> = createBinaryMinHeap<IPart>(
    (a, b) => a.bend > b.bend,
  );
  const middle: number[] = [];
  const half: number[] = [];
  for (let axis: number = 0; axis < 3; ++axis) {
    middle.push(midpoint(bounds[axis]!, bounds[axis + 3]!));
    half.push(bounds[axis + 3]! / 2 - bounds[axis]! / 2);
  }
  parts.push({ middle, half, bend: bendWithin(field, middle, half) });
  for (let split: number = 0; ; ++split) {
    const part: IPart = parts.pop();
    if (part.bend <= least) return least;
    const widest: number = Math.max(...part.half);
    // An overflowing bound leaves no step, and the caller reads the field itself.
    const divides: boolean = part.bend < Infinity && split < MOST_SPLITS &&
      2 * widest > Math.sqrt(8 * deviation / part.bend);
    if (!divides) return part.bend < Infinity ? part.bend : Infinity;
    const axis: number = part.half.indexOf(widest);
    for (const side of [-1, 1] as const) {
      const middle: number[] = part.middle.slice();
      const half: number[] = part.half.slice();
      half[axis] = widest / 2;
      middle[axis] = middle[axis]! + side * half[axis]!;
      const own: number = bendWithin(field, middle, half);
      // A part bends no more than the whole that holds it.
      parts.push({ middle, half, bend: own < part.bend ? own : part.bend });
    }
  }
}

/** A box within the field's box, and the bound of the bend in it. */
interface IPart {
  readonly middle: readonly number[];
  readonly half: readonly number[];
  readonly bend: number;
}

/**
 * Bound the bend within the ball about a box.
 *
 * With the compact map t, the distance d and x = d / r, a second derivative along an
 * axis is t''(d) d_a^2 + t'(d) d_aa. Over the slope 15 / (16 r) its factors are
 * 4 |x - x^3| / r and (1 - x^2)^2.
 *
 * Derived from `evaluateHermiteField`, with the offset u from a centre, its length r,
 * the unit way n = u / r and c = beta . n. A centre adds to d_aa
 *
 *     3 alpha r (1 + n_a^2) + 3 (c (1 - n_a^2) + 2 beta_a n_a),
 *
 * which is at most 6 |alpha| r + 6 |beta|. A centre farther than the diameter of the
 * ball is expanded about the middle, so that the centres cancel as they do in the
 * field. The third derivatives v, v, w along units are at most
 * 6 |alpha| + 13 |beta| / r, and the fourth ones a, a, v, v at most
 * 9 |alpha| / r + 29 |beta| / r^2, at the least distance r of the ball. A nearer
 * centre has no expansion, and its greatest values count.
 */
function bendWithin(
  { centres, alphas, betas, radius }: IAutoMovieImplicitRegion,
  middle: readonly number[],
  half: readonly number[],
): number {
  // The parts of a split box meet within the rounding of their middles.
  const reach: number[] = half.map(
    (one, axis) => one + 8 * Number.EPSILON * (Math.abs(middle[axis]!) + one),
  );
  const ball: number = Math.sqrt(
    squareOf(reach[0]!) + squareOf(reach[1]!) + squareOf(reach[2]!),
  );
  let distance: number = 0;
  const slope: number[] = [0, 0, 0];
  /** The second derivatives xx, yy, zz, xy, xz and yz of the far centres. */
  const second: number[] = [0, 0, 0, 0, 0, 0];
  /** The third derivatives a, a, b of the far centres, at 3 a + b. */
  const third: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  let thirdMost: number = 0;
  let fourthMost: number = 0;
  let nearMost: number = 0;
  // The sums of the greatest terms, which carry the rounding.
  let terms0: number = 0;
  let terms1: number = 0;
  let terms2: number = 0;
  for (let j: number = 0; j < alphas.length; ++j) {
    const alpha: number = alphas[j]!;
    const beta: readonly number[] = [
      betas[3 * j]!,
      betas[3 * j + 1]!,
      betas[3 * j + 2]!,
    ];
    const u: readonly number[] = [
      middle[0]! - centres[3 * j]!,
      middle[1]! - centres[3 * j + 1]!,
      middle[2]! - centres[3 * j + 2]!,
    ];
    const far: number = Math.sqrt(
      squareOf(u[0]!) + squareOf(u[1]!) + squareOf(u[2]!),
    );
    const cubic: number = Math.abs(alpha);
    const vector: number = Math.sqrt(
      squareOf(beta[0]!) + squareOf(beta[1]!) + squareOf(beta[2]!),
    );
    const along: number = beta[0]! * u[0]! + beta[1]! * u[1]! + beta[2]! * u[2]!;
    distance += alpha * far * far * far + 3 * far * along;
    terms0 += (cubic * far + 3 * vector) * far * far;
    terms1 += 6 * (cubic * far + vector) * far;
    terms2 += 6 * (cubic * far + vector);
    // A centre at the middle adds no slope there.
    if (far > 0)
      for (let a: number = 0; a < 3; ++a)
        slope[a] = slope[a]! + 3 * (alpha * far + along / far) * u[a]! + 3 * far * beta[a]!;
    if (far <= 2 * ball) {
      nearMost += 6 * (cubic * (far + ball) + vector);
      continue;
    }
    const [x, y, z]: readonly [number, number, number] = [
      u[0]! / far,
      u[1]! / far,
      u[2]! / far,
    ];
    const way: readonly number[] = [x, y, z];
    const c: number = along / far;
    const round: number = 3 * (alpha * far + c);
    const out: number = 3 * (alpha * far - c);
    second[0] = second[0]! + round + out * x * x + 6 * beta[0]! * x;
    second[1] = second[1]! + round + out * y * y + 6 * beta[1]! * y;
    second[2] = second[2]! + round + out * z * z + 6 * beta[2]! * z;
    second[3] = second[3]! + out * x * y + 3 * (x * beta[1]! + y * beta[0]!);
    second[4] = second[4]! + out * x * z + 3 * (x * beta[2]! + z * beta[0]!);
    second[5] = second[5]! + out * y * z + 3 * (y * beta[2]! + z * beta[1]!);
    for (let a: number = 0; a < 3; ++a) {
      const na: number = way[a]!;
      const flat: number = 1 - na * na;
      for (let b: number = 0; b < 3; ++b) {
        const nb: number = way[b]!;
        const same: number = a === b ? 1 : 0;
        third[3 * a + b] = third[3 * a + b]! +
          3 * alpha * (nb * flat + 2 * na * same) +
          (3 / far) * (beta[b]! * flat +
            c * (3 * na * na * nb - nb - 2 * na * same) +
            2 * beta[a]! * (same - na * nb));
      }
    }
    const least: number = far - ball;
    thirdMost += 6 * cubic + (13 * vector) / least;
    fourthMost += (9 * cubic + (29 * vector) / least) / least;
  }

  const rounding: number = 64 * (alphas.length + 8) * Number.EPSILON;
  const square: number = (ball * ball) / 2;
  // The change of the slope over the ball follows from the second derivatives at
  // the middle, the third ones beyond it and the near centres.
  const turning: number = Math.sqrt(
    squareOf(second[0]!) + squareOf(second[1]!) + squareOf(second[2]!) +
      2 * (squareOf(second[3]!) + squareOf(second[4]!) + squareOf(second[5]!)),
  );
  const steepest: number =
    Math.sqrt(squareOf(slope[0]!) + squareOf(slope[1]!) + squareOf(slope[2]!)) +
    ball * (turning + nearMost) + square * thirdMost +
    rounding * (terms1 + ball * terms2);
  const span: number = ball * steepest + rounding * terms0;
  const low: number = (distance - span) / radius;
  const high: number = (distance + span) / radius;
  // Beyond the support the compact field is constant.
  if (low >= 1 || high <= -1) return 0;

  let bends: number = 3 * (square * fourthMost + nearMost + rounding * terms2);
  for (let a: number = 0; a < 3; ++a) {
    bends += Math.abs(second[a]!);
    for (let b: number = 0; b < 3; ++b)
      bends += Math.abs(third[3 * a + b]!) * reach[b]!;
  }
  const nearest: number = low > 0 ? low : high < 0 ? -high : 0;
  const farthest: number = Math.min(1, Math.max(Math.abs(low), Math.abs(high)));
  // x - x^3 rises to 1 / sqrt(3) and falls behind it.
  const at: number = nearest > CREST ? nearest : Math.min(farthest, CREST);
  return (1 + rounding) *
    ((4 / radius) * at * (1 - at * at) * squareOf(steepest) +
      squareOf(1 - nearest * nearest) * bends);
}

/** Where the compact map bends most, as a share of its radius: 1 / sqrt(3). */
const CREST: number = Math.sqrt(1 / 3);

/**
 * Own: the splits that one field may take. Each reads all centres twice. A field
 * that needs more is sampled more finely than its error asks for.
 */
const MOST_SPLITS: number = 1024;
