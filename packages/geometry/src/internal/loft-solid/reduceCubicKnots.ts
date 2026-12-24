import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftFacing } from "./ILoftFacing";

/**
 * Keep the fewest samples of closed lines whose C2 cubics hold all of them.
 *
 * Knots go one group at a time, always the one whose removal deviates least
 * (Lyche and Morken 1987). The samples that stay settle where their curve runs
 * through the middle of the others. The deviation is that of the curve
 * `weighCubicKnots` draws through them, on knots at their chords, and it counts
 * every original sample.
 *
 * The lines lie on a skin. A sample that slides along the skin leaves it only by
 * the bend of the skin over that way, so the deviation counts the distance along
 * the normal and half the curvature times the square of the slide.
 */
export function reduceCubicKnots(lines: readonly (readonly AutoMovieVector3Tuple[])[], options: {
  /** How the skin lies at every sample of every line. */
  readonly facing: readonly (readonly ILoftFacing[])[];
  /** Largest distance of a sample from its curve across the skin. */
  readonly tolerance: number;
  /** Indices that go together. Samples in no group stay. */
  readonly groups: readonly (readonly number[])[];
  /** Fewest samples to keep. */
  readonly minimum: number;
  /** Each line has the knots of its own chords. Otherwise all share the mean ones. */
  readonly own: boolean;
  /** Samples at which the curve ends on both sides. */
  readonly corners?: readonly number[];
  /** Samples that stay and keep their places. */
  readonly fixed?: readonly number[];
  /** Keep an even number of samples. */
  readonly even?: boolean;
}): {
  /** Indices of the samples that stay, in order. */
  kept: number[];
  /** Places of the samples that stay on every line. */
  places: AutoMovieVector3Tuple[][];
} {
  const { facing, tolerance, groups, minimum, own, corners = [], fixed = [], even = false } = options;
  const every: number[] = lines[0]!.map((_, i) => i);
  const families: IFamily[] = own
    ? lines.map((line, l) => ({
        lines: [line],
        facing: [facing[l]!],
        clock: count([line]),
        corners,
        fixed,
      }))
    : [{ lines, facing, clock: count(lines), corners, fixed }];

  /** Largest deviation of the curves through some samples. Beyond the tolerance it is infinite. */
  const deviate = (alive: readonly number[]): number => {
    let worst: number = 0;
    for (const family of families) {
      const { far } = settle(family, alive, tolerance);
      if (far > tolerance) return Infinity;
      worst = Math.max(worst, far);
    }
    return worst;
  };

  let alive: number[] = every;
  let last: number[] = every;
  const without = (group: readonly number[]): number[] => alive.filter(
    (i) => !group.includes(i),
  );
  let queue: { group: readonly number[]; cost: number }[] = groups
    .map((group) => ({ group, cost: deviate(without(group)) }));
  for (;;) {
    queue =
      queue.filter(({ group, cost }) => cost <= tolerance && alive.length - group.length >= minimum);
    if (!queue.length) break;
    // The cost of a removal grows as others go, so only the least one needs a new look.
    queue.sort((a, b) => a.cost - b.cost);
    const least: (typeof queue)[number] = queue[0]!;
    const left: number[] = without(least.group);
    least.cost = deviate(left);
    if (least.cost > Math.min(tolerance, queue[1]?.cost ?? Infinity)) continue;
    [last, alive] = [alive, left];
    queue.shift();
  }
  const kept: number[] = even && alive.length % 2 ? last : alive;
  return {
    kept,
    places: families.flatMap((family) => settle(family, kept, 0).places),
  };
}

/** Lines that share their knots. */
interface IFamily {
  readonly lines: readonly (readonly AutoMovieVector3Tuple[])[];
  readonly facing: readonly (readonly ILoftFacing[])[];
  readonly clock: readonly number[];
  readonly corners: readonly number[];
  readonly fixed: readonly number[];
}

/** Copies of the knots beside a period. The far ends of a cubic lose nine tenths of their hold in two knots. */
const BESIDE: number = 8;

/**
 * Rounds of settling. A round leaves at most three fifths of the way: a cubic
 * through alternating values, averaged by the hats of its knots, keeps 4 / pi^2
 * of them, and every slower wave keeps more.
 */
const ROUNDS: number = 6;

/** Mean chords through the samples of closed lines, summed from the first and closed by the period. */
function count(lines: readonly (readonly AutoMovieVector3Tuple[])[]): number[] {
  const n: number = lines[0]!.length;
  const knots: number[] = [0];
  for (let k = 1; k <= n; ++k) {
    let mean: number = 0;
    for (const line of lines) {
      const [a, b] = [line[k - 1]!, line[k % n]!];
      mean += hypotBinary64(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / lines.length;
    }
    knots.push(knots[k - 1]! + mean);
  }
  return knots;
}

/**
 * Move the samples that stay until their curves pass within the tolerance, or
 * as near as the rounds bring them.
 *
 * Every round moves a sample by the mean of the deviations beside it, weighed by
 * the hat of its knot, after the progressive fit of Deng and Lin (2014). Only
 * the part square to the curve counts, so a sample a little farther on the same
 * curve is no deviation.
 */
function settle(
  family: IFamily, alive: readonly number[], tolerance: number,
): { far: number; places: AutoMovieVector3Tuple[][] } {
  let places: AutoMovieVector3Tuple[][] = family.lines.map((line) =>
    alive.map((i) => line[i]!),
  );
  let best: { far: number; places: AutoMovieVector3Tuple[][] } = {
    far: Infinity,
    places,
  };
  for (let round = 0; round < ROUNDS; ++round) {
    const { far, moved } = measure(family, alive, places);
    if (far < best.far) best = { far, places };
    if (far <= tolerance) break;
    places = moved;
  }
  return best;
}

function measure(
  { lines, facing, clock, corners, fixed }: IFamily, alive: readonly number[],
  places: readonly (readonly AutoMovieVector3Tuple[])[],
): { far: number; moved: AutoMovieVector3Tuple[][] } {
  const [n, m]: [number, number] = [clock.length - 1, alive.length];
  const knots: number[] = count(places);
  const wide: number = m + 2 * BESIDE;
  const at = (e: number): number => (((e - BESIDE) % m) + m) % m;
  // Points may meet.
  const steps: number[] = Array.from({ length: wide }, (_, e) =>
    Math.max(knots[at(e) + 1]! - knots[at(e)]!, 1e-9 * (knots[m]! || 1)),
  );

  // Second derivatives at the knots. The elimination is the same for every line.
  const free: boolean[] = steps.map(
    (_, e) => e > 0 && e < wide - 1 && !corners.includes(alive[at(e)]!),
  );
  const share: number[] = [0];
  const pivot: number[] = [1];
  for (let e = 1; e < wide; ++e) {
    pivot.push(
      free[e]
        ? 2 * (steps[e - 1]! + steps[e]!) - steps[e - 1]! * share[e - 1]!
        : 1,
    );
    share.push(free[e] ? steps[e]! / pivot[e]! : 0);
  }
  const time = (i: number): number => clock[i % n]! + (i >= n ? clock[n]! : 0);

  let far: number = 0;
  const off: Float64Array = new Float64Array(3);
  const way: Float64Array = new Float64Array(3);
  const bends: Float64Array[] = [0, 1, 2].map(() => new Float64Array(wide));
  const moved: AutoMovieVector3Tuple[][] = lines.map((line, l) => {
    const held: readonly AutoMovieVector3Tuple[] = places[l]!;
    for (let a = 0; a < 3; ++a) {
      const bend: Float64Array = bends[a]!;
      const value = (e: number): number => held[at(e)]![a]!;
      for (let e = 1; e < wide; ++e) {
        const pull: number = free[e]
          ? 6 * ((value(e + 1) - value(e)) / steps[e]! - (value(e) - value(e - 1)) / steps[e - 1]!) : 0;
        bend[e] = free[e] ? (pull - steps[e - 1]! * bend[e - 1]!) / pivot[e]! : 0;
      }
      for (let e = wide - 2; e > 0; --e) bend[e]! -= share[e]! * bend[e + 1]!;
    }
    const pulls: Float64Array = new Float64Array(4 * m);
    for (let k = 0; k < m; ++k) {
      const next: number = (k + 1) % m;
      const [from, to]: [number, number] = [alive[k]!, k + 1 < m ? alive[k + 1]! : alive[0]! + n];
      const [p, q] = [held[k]!, held[next]!];
      const h: number = steps[k + BESIDE]!;
      for (let i = from; i < to; ++i) {
        const u: number = (time(i) - time(from)) / ((time(to) - time(from)) || 1);
        const v: number = 1 - u;
        const sample: AutoMovieVector3Tuple = line[i % n]!;
        const { normal, curvature, slack = 0 } = facing[l]![i % n]!;
        let [turn, long, size, rise]: [number, number, number, number] = [0, 0, 0, 0];
        for (let a = 0; a < 3; ++a) {
          const left: number = bends[a]![k + BESIDE]!;
          const right: number = bends[a]![k + BESIDE + 1]!;
          off[a] = sample[a]! - v * p[a]! - u * q[a]! + u * v * ((1 + v) * left + (1 + u) * right) * h * h / 6;
          way[a] = (q[a]! - p[a]!) / h + ((3 * u * u - 1) * right - (3 * v * v - 1) * left) * h / 6;
          turn += off[a]! * way[a]!;
          long += way[a]! * way[a]!;
        }
        for (let a = 0; a < 3; ++a) {
          const square: number = off[a]! - turn / (long || 1) * way[a]!;
          size += square * square;
          rise += square * normal[a]!;
          pulls[4 * k + a]! += v * square;
          pulls[4 * next + a]! += u * square;
        }
        pulls[4 * k + 3]! += v;
        pulls[4 * next + 3]! += u;
        // Where the skin folds sharply the whole distance counts at most.
        far = Math.max(far, Math.min(Math.sqrt(size), Math.abs(rise) + curvature * (size - rise * rise) / 2) - slack);
      }
    }
    return held.map((place, k) => (fixed.includes(alive[k]!) ? place
      : [0, 1, 2].map((a) => place[a]! + pulls[4 * k + a]! / pulls[4 * k + 3]!) as AutoMovieVector3Tuple));
  });
  return { far, moved };
}
