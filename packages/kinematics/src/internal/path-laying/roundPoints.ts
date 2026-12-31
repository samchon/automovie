import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { withPoseScratch } from "../pose-solve/withPoseScratch";

/**
 * Move points within their rounds so that the smooth curve through them bends less.
 *
 * The bending of the cubic pieces is quadratic in the values and the slopes, and so is a
 * weight times the squared distance of a point from where it is stated. The least sum is
 * one linear system in which only neighbours meet.
 *
 * Each weight follows from the round. Between neighbours that hold still a point would go
 * to the line that joins them, against a stiffness that both intervals tell. The weight is
 * the one with which it stops at its round, and 0 where the line lies within it. The
 * neighbours move as well, so a point that still ends outside is pulled back onto its round.
 *
 * @param work Charged the numbers of the system before it is solved.
 * @returns The values in order. Points without a round keep theirs.
 */
export function roundPoints(
  points: readonly IRounded[],
  work?: IAutoMovieWorkObserver,
): readonly (readonly number[])[] {
  if (points.length < 3 || points.every(({ round }) => round === 0))
    return points.map(({ value }) => value);
  work?.debit("operations", points.length * (4 + 2 * points[0]!.value.length));
  const distance = (a: readonly number[], b: readonly number[]): number =>
    Math.sqrt(
      a.reduce((sum, one, c) => {
        const delta = one - b[c]!;
        return sum + delta * delta;
      }, 0),
    );
  const weights: readonly number[] = points.map(
    ({ at, value, round }, index) => {
      const [former, next] = [points[index - 1], points[index + 1]];
      if (round === 0 || !former || !next) return 0;
      const [before, after]: readonly [number, number] = [
        at - former.at,
        next.at - at,
      ];
      const share: number = before / (before + after);
      const pulled: number = distance(
        value,
        former.value.map((one, c) => one + share * (next.value[c]! - one)),
      );
      const product = before * after;
      const stiffness: number = (3 * (before + after)) / (product * product);
      return stiffness * Math.max(0, pulled / round - 1);
    },
  );
  return withPoseScratch(work, (allocate) => solveBending(points, weights, allocate)).map((moved, index) => {
    const { value, round } = points[index]!;
    const off: number = distance(moved, value);
    return off <= round
      ? moved
      : value.map((one, c) => one + ((moved[c]! - one) * round) / off);
  });
}

/** A value that a way may miss by some distance. */
interface IRounded {
  /** Its parameter. */
  readonly at: number;

  /** One number for each component. */
  readonly value: readonly number[];

  /** The first derivative there, or `null` when it is free. */
  readonly slope: readonly number[] | null;

  /** Greatest distance from the value. With 0 it is met. */
  readonly round: number;
}

/**
 * The values with the least bending and weighted distances.
 *
 * Eliminate forward over blocks of two unknowns, the value and the slope, and read back.
 */
function solveBending(
  points: readonly IRounded[],
  weights: readonly number[],
  allocate: (size: number) => Float64Array,
): readonly (readonly number[])[] {
  const count: number = points.length;
  const width: number = points[0]!.value.length;
  // For each point the two factors of each unknown of the next one, and the right side.
  const next: Float64Array = allocate(4 * count);
  const states: Float64Array = allocate(2 * width * count);
  for (let index: number = 0; index < count; ++index) {
    const { at, value, slope, round } = points[index]!;
    const before: number = index === 0 ? 0 : 1 / (at - points[index - 1]!.at);
    const after: number = index === count - 1
      ? 0
      : 1 / (points[index + 1]!.at - at);
    const weight: number = weights[index]!;
    const cross: number = 6 * ((after * after) - (before * before));
    const [fixed, held]: readonly [boolean, boolean] = [
      round === 0,
      slope !== null,
    ];
    const own: number[] = [
      fixed
        ? 1
        : 12 * (AutoMovieGeometryMath.pow(before, 3) + AutoMovieGeometryMath.pow(after, 3)) + weight,
      fixed ? 0 : cross,
      held ? 0 : cross,
      held ? 1 : 4 * (before + after),
    ];
    const back: readonly number[] = [
      fixed ? 0 : -12 * AutoMovieGeometryMath.pow(before, 3),
      fixed ? 0 : -6 * (before * before),
      held ? 0 : 6 * (before * before),
      held ? 0 : 2 * before,
    ];
    const ahead: readonly number[] = [
      fixed ? 0 : -12 * AutoMovieGeometryMath.pow(after, 3),
      fixed ? 0 : 6 * (after * after),
      held ? 0 : -6 * (after * after),
      held ? 0 : 2 * after,
    ];
    const former: number = 4 * (index - 1);
    if (index > 0)
      for (const row of [0, 1] as const)
        for (const column of [0, 1] as const)
          own[2 * row + column]! -=
            back[2 * row]! * next[former + column]! +
            back[2 * row + 1]! * next[former + 2 + column]!;
    const [a, b, c2, d]: readonly number[] = own;
    const determinant: number = a! * d! - b! * c2!;
    const divide = (
      first: number,
      second: number,
    ): readonly [number, number] => [
      (d! * first - b! * second) / determinant,
      (a! * second - c2! * first) / determinant,
    ];
    for (const column of [0, 1] as const)
      [next[4 * index + column], next[4 * index + 2 + column]] = divide(ahead[column]!, ahead[2 + column]!);
    for (let c: number = 0; c < width; ++c) {
      const spot: number = 2 * width * index + c;
      const prior: number = spot - 2 * width;
      const known = (row: 0 | 1, right: number): number =>
        right -
        (index === 0
          ? 0
          : back[2 * row]! * states[prior]! + back[2 * row + 1]! * states[prior + width]!);
      [states[spot], states[spot + width]] = divide(
        known(0, fixed ? value[c]! : weight * value[c]!),
        known(1, slope ? slope[c]! : 0),
      );
    }
  }
  for (let index: number = count - 2; index >= 0; --index)
    for (let c: number = 0; c < width; ++c) {
      const spot: number = 2 * width * index + c;
      const later: number = spot + 2 * width;
      const [value, slope]: readonly [number, number] = [
        states[later]!,
        states[later + width]!,
      ];
      states[spot]! -= next[4 * index]! * value + next[4 * index + 1]! * slope;
      states[spot + width]! -=
        next[4 * index + 2]! * value + next[4 * index + 3]! * slope;
    }
  return points.map((_, index) =>
    Array.from(states.subarray(2 * width * index, 2 * width * index + width)),
  );
}
