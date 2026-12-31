import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import { probeHumanSize } from "./probeHumanSize";

/**
 * The sizes with the least squares of their misses, all found together by the method of Levenberg and Marquardt.
 *
 * Two sizes that each answer the same miss for themselves pass their goal and come back for ever. Here every step knows what
 * each size does to each miss, and one that leads away is taken back and shortened. So the search rests, and where no sizes
 * meet everything it rests at those that share the misses out by their weights.
 *
 * @param read Misses at some sizes, each in the unit in which it counts.
 * @param from Sizes to begin with, in millimetres.
 * @param bounds The least and the greatest of each size.
 * @param rounds Steps at most. A caller whose misses change with something else beside these sizes takes a few and comes again.
 * @param differentiate Columns of the active residual Jacobian. A singular or changing support can request bounded probes instead.
 * @reference Marquardt (1963), "An algorithm for least-squares estimation of nonlinear parameters", J Soc Indust Appl Math 11:431-441.
 */
export function settleHumanSizes(
  read: (sizes: readonly number[]) => readonly number[], from: readonly number[], bounds: readonly (readonly [least: number, most: number])[],
  rounds: number = ROUNDS, tolerance?: number,
  differentiate?: (sizes: readonly number[]) => readonly (readonly number[])[] | undefined,
): readonly number[] {
  const inside = (sizes: readonly number[]): readonly number[] => sizes.map(
    (size, i) => Math.min(bounds[i]![1], Math.max(bounds[i]![0], size)),
  );
  const weigh = (misses: readonly number[]): number => misses.reduce(
    (sum, miss) => sum + miss * miss,
    0,
  );
  const met = (current: readonly number[]): boolean =>
    tolerance !== undefined && current.every((miss) => Math.abs(miss) <= tolerance);
  let sizes: readonly number[] = inside(from);
  let misses: readonly number[] = read(sizes);
  if (met(misses)) return sizes;
  let damping: number = DAMPING;
  let scratch: Float64Array | undefined;
  for (let round: number = 0; round < rounds; ++round) {
    const gains: readonly (readonly number[])[] = differentiate?.(sizes) ?? sizes.map((size, i) => {
      const [low, high] = bounds[i]!;
      if (low === high) return [];
      const probe: number = probeHumanSize(size, low, high, TRIAL);
      const step: number = probe - size;
      return read(sizes.map((one, k) => (k === i ? probe : one))).map(
        (miss, k) => (miss - misses[k]!) / step,
      );
    });
    const falls: number[] = gains.map(
      (gain) => -gain.reduce((sum, one, k) => sum + one * misses[k]!, 0),
    );
    // A size at its bound that would go on beyond it stands there, and the others find their best beside it.
    const free: number[] = sizes.flatMap(
      (size, i) => ((falls[i]! > 0 ? size < bounds[i]![1] : size > bounds[i]![0]) && gains[i]!.some((
        one,
      ) => one !== 0)
        ? [i]
        : []),
    );
    // A single zero component can still move through a mixed product.
    // Only a zero gradient on the entire free set has no descent.
    if (!free.some((i) => falls[i] !== 0)) return sizes;
    // Cholesky reads each diagonal and the entries to its left. Form
    // those products in their original order, once per unordered pair.
    const rows: number[][] = free.map((i, row) =>
      Array.from({ length: row + 1 }, (_, column) =>
        gains[i]!.reduce((sum, one, m) => sum + one * gains[free[column]!]![m]!, 0),
      ),
    );
    const right = free.map((i) => falls[i]!);
    const weight = weigh(misses);
    if (!scratch || scratch.length < free.length * free.length)
      scratch = new Float64Array(free.length * free.length);
    const move = (steps: readonly number[]): readonly number[] => {
      const trial = sizes.slice();
      for (let j = 0; j < free.length; ++j) {
        const i = free[j]!;
        trial[i] = Math.min(bounds[i]![1], Math.max(bounds[i]![0], sizes[i]! + steps[j]!));
      }
      return trial;
    };
    let next: { readonly sizes: readonly number[]; readonly misses: readonly number[] } | undefined;
    for (let attempt: number = 0; attempt < TRIES && !next; ++attempt) {
      const solve = AutoMovieGeometryDenseLinearAlgebraOperations.prepareDenseCholesky(
        rows,
        rows.map((row, i) => damping * row[i]!),
        scratch,
      );
      if (solve) {
        const moves = solve(right);
        const trial = move(moves);
        const left = read(trial);
        if (weigh(left) < weight) next = { sizes: trial, misses: left };
        else if (attempt + 1 < TRIES) {
          // A step tangent to a curved constraint misses it by the nonlinear part of the change.
          // Correct only that part with the same factorization, within the same budget of trials.
          const bend = left.map((value, k) => value - misses[k]! - free.reduce((
            sum,
            i,
          ) =>
            sum + gains[i]![k]! * (trial[i]! - sizes[i]!), 0));
          const correction = solve(
            free.map(
              (i) => -gains[i]!.reduce((sum, gain, k) => sum + gain * bend[k]!, 0),
            ),
          );
          // Beyond half the first step the quadratic approximation no longer controls the turn.
          if (4 * weigh(correction) <= weigh(moves)) {
            ++attempt;
            const along = move(moves.map((value, i) => value + correction[i]!));
            const after = read(along);
            if (weigh(after) < weight)
              next = { sizes: along, misses: after };
          }
        }
      }
      damping = next ? damping / HARDER : damping * HARDER;
    }
    if (next) {
      // Where misses remain, their bend is no part of the slopes, so a full step can pass the least, land nearly as far beyond it and
      // come back for ever. The parabola through both ends of the way, with the slope at its start, has its least where the step should end.
      const far = next;
      const slope: number = falls.reduce((sum, fall, i) => sum + fall * (far.sizes[i]! - sizes[i]!), 0);
      const farWeight = weigh(far.misses);
      const share: number = slope / (farWeight - weight + 2 * slope);
      if (share > 0 && share < PASSED) {
        const back: readonly number[] = inside(sizes.map((size, i) => size + share * (far.sizes[i]! - size)));
        const left: readonly number[] = read(back);
        if (weigh(left) < farWeight) next = { sizes: back, misses: left };
      }
    }
    if (!next) return sizes;
    const moved: number = Math.max(
      ...next.sizes.map((size, i) => Math.abs(size - sizes[i]!)),
    );
    ({ sizes, misses } = next);
    if (moved < STILL || met(misses)) return sizes;
  }
  return sizes;
}
/** Millimetres by which each size is moved to read what it changes. */
const TRIAL: number = 0.01;
/** Sizes that move by less than this, in millimetres, stand. */
const STILL: number = 1e-4;
const ROUNDS: number = 10;
/** How strongly the first step is held back, how much stronger after one that leads away, and after how many of those the sizes stand. */
const DAMPING: number = 1e-6;
const HARDER: number = 10;
/** Own choice: a step whose least lies before this share of its way is shortened to it. One nearer its end is worth no reading. */
const PASSED: number = 0.8;

const TRIES: number = 10;
