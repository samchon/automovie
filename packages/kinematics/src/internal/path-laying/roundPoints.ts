import { AutoMovieGeometryMath } from "@automovie/geometry";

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

/** What one solve gives. */
interface ISolved {
  /** The value and the slope of each point, one number for each component. */
  readonly states: Float64Array;

  /** Distance of each point from its stated value. */
  readonly distances: readonly number[];

  /** Greatest distance over its round. */
  readonly worst: number;

  /** The integral of the squared second derivative. */
  readonly bending: number;
}

/** Halvings of the interval in which the last common weight lies. */
const HALVINGS = 20;

/** Rounds in which each point gets a weight of its own. */
const WEIGHINGS = 24;

/** Power by which the weight of a point follows its share of its round. */
const POWER = 1.5;

/** Share by which the rounds are taken smaller, so that the stated ones hold. */
const INSIDE = 1e-3;

/** Share of its round below which a point no longer loses weight. */
const LEAST_SHARE = 1e-6;

/** A common weight below which no point is felt. */
const FREE = AutoMovieGeometryMath.pow(2, 60);

/**
 * Move points within their rounds so that the smooth curve through them bends least.
 *
 * The bending of the cubic pieces is quadratic in the values and the slopes, and so is a
 * weight times the squared distance of a point from where it is stated. The least sum is
 * one linear system in which only neighbours meet. A common weight is lowered until one
 * point leaves its round. Then each point gets a weight of its own, which grows where it is
 * outside and falls where it is inside, as the multiplier of its bound has to. The way with
 * the least bending of all that kept every round is taken.
 *
 * @returns The values in order. Points without a round keep theirs.
 */
export function roundPoints(
  points: readonly IRounded[],
): readonly (readonly number[])[] {
  if (points.length < 3 || points.every(({ round }) => round === 0))
    return points.map((
    { value },
  ) => value);
  const [count, width]: readonly [number, number] = [
    points.length,
    points[0]!.value.length,
  ];
  const extent: number = Math.max(
    ...points.map(({ value }) => Math.sqrt(value.reduce((sum, one, c) => sum + (one - points[0]!.value[c]!) ** 2, 0))),
  );
  // One place alone has nothing to round.
  if (extent === 0) return points.map(({ value }) => value);
  const evenly = (share: number): readonly number[] => points.map(
    ({ round }) => (round === 0 ? 0 : (extent / round) ** 2 / share),
  );

  let low: number = AutoMovieGeometryMath.pow(2, -40);
  let kept: ISolved = solve(evenly(low));
  while (kept.worst > 1) kept = solve(evenly((low /= 1024)));
  let high: number = low;
  for (;;) {
    high = 2 * low;
    const next: ISolved = solve(evenly(high));
    if (next.worst > 1) break;
    [low, kept] = [high, next];
    if (low >= FREE) return read(kept);
  }
  for (let halving: number = 0; halving < HALVINGS; ++halving) {
    const middle: number = (low + high) / 2;
    const next: ISolved = solve(evenly(middle));
    if (next.worst > 1) high = middle;
    else [low, kept] = [middle, next];
  }
  let weights: readonly number[] = evenly(low);
  let last: ISolved = kept;
  for (let weighing: number = 0; weighing < WEIGHINGS; ++weighing) {
    weights = weights.map((weight, index) => {
      const { round } = points[index]!;
      return round === 0 ? 0 : weight * AutoMovieGeometryMath.pow(Math.max(LEAST_SHARE, last.distances[index]! / (round * (1 - INSIDE))), POWER);
    });
    last = solve(weights);
    if (last.worst <= 1 && last.bending < kept.bending) kept = last;
  }
  return read(kept);

  function read({ states }: ISolved): readonly (readonly number[])[] {
    return points.map((_, index) =>
      Array.from(states.subarray(2 * width * index, 2 * width * index + width)),
    );
  }

  /** Eliminate forward over blocks of two unknowns, the value and the slope, and read back. */
  function solve(weights: readonly number[]): ISolved {
    // For each point the two factors of each unknown of the next one, and the right side.
    const next: Float64Array = new Float64Array(4 * count);
    const states: Float64Array = new Float64Array(2 * width * count);
    for (let index: number = 0; index < count; ++index) {
      const { at, value, slope, round } = points[index]!;
      const before: number = index === 0 ? 0 : 1 / (at - points[index - 1]!.at);
      const after: number = index === count - 1
        ? 0
        : 1 / (points[index + 1]!.at - at);
      const weight: number = weights[index]!;
      const cross: number = 6 * (after ** 2 - before ** 2);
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
        fixed ? 0 : -6 * before ** 2,
        held ? 0 : 6 * before ** 2,
        held ? 0 : 2 * before,
      ];
      const ahead: readonly number[] = [
        fixed ? 0 : -12 * AutoMovieGeometryMath.pow(after, 3),
        fixed ? 0 : 6 * after ** 2,
        held ? 0 : -6 * after ** 2,
        held ? 0 : 2 * after,
      ];
      const right = (row: 0 | 1, c: number): number =>
        row === 0
          ? fixed
            ? value[c]!
            : weight * value[c]!
          : slope
            ? slope[c]!
            : 0;
      const former: number = 4 * (index - 1);
      if (index > 0)
        for (const row of [0, 1] as const)
          for (const column of [0, 1] as const)
            own[2 * row +
              column]! -=
              back[2 *
              row]! * next[former +
              column]! + back[2 * row +
              1]! * next[former +
              2 +
              column]!;
      const [a, b, c2, d]: readonly number[] = own;
      const determinant: number = a! * d! - b! * c2!;
      const divide = (
        first: number,
        second: number,
      ): readonly [number, number] =>
        [
          (d! * first - b! * second) / determinant,
          (a! * second - c2! * first) / determinant,
        ];
      for (const column of [0, 1] as const)
        [next[4 * index + column], next[4 * index + 2 + column]] = divide(ahead[column]!, ahead[2 + column]!);
      for (let c: number = 0; c < width; ++c) {
        const [spot, prior]: readonly [number, number] = [
          2 * width * index + c,
          2 * width * (index - 1) + c,
        ];
        const known = (row: 0 | 1): number =>
          right(row, c) -
            (index === 0 ? 0 : back[2 * row]! * states[prior]! + back[2 * row + 1]! * states[prior + width]!);
        [states[spot], states[spot + width]] = divide(known(0), known(1));
      }
    }
    for (let index: number = count - 2; index >= 0; --index)
      for (let c: number = 0; c < width; ++c) {
        const [spot, later]: readonly [number, number] = [
          2 * width * index + c,
          2 * width * (index + 1) + c,
        ];
        const [value, slope]: readonly [number, number] = [
          states[later]!,
          states[later + width]!,
        ];
        states[spot]! -=
          next[4 *
          index]! * value + next[4 * index +
          1]! * slope;
        states[spot +
          width]! -=
          next[4 * index +
          2]! * value + next[4 * index +
          3]! * slope;
      }

    const distances: readonly number[] = points.map(({ value, round }, index) =>
      round === 0
        ? 0
        : Math.sqrt(
            value.reduce(
              (sum, one, c) => sum + (states[2 * width * index + c]! - one) ** 2,
              0,
            ),
          ),
    );
    const worst: number = distances.reduce(
      (most, one, index) => (points[index]!.round === 0
        ? most
        : Math.max(most, one / points[index]!.round)),
      0,
    );
    let bending: number = 0;
    for (let index: number = 0; index < count - 1; ++index) {
      const h: number = points[index + 1]!.at - points[index]!.at;
      for (let c: number = 0; c < width; ++c) {
        const [from, to]: readonly [number, number] = [
          2 * width * index + c,
          2 * width * (index + 1) + c,
        ];
        const [step, s0, s1]: readonly [number, number, number] = [
          (states[to]! - states[from]!) / h,
          states[from + width]!,
          states[to + width]!,
        ];
        bending +=
          (12 * step * (step -
          s0 -
          s1) +
          4 * (s0 * s0 +
          s0 * s1 +
          s1 * s1)) / h;
      }
    }
    return { states, distances, worst, bending };
  }
}
