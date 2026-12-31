import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";
import type { IAutoMovieQuadraticRow } from "@automovie/interface";

/**
 * Find the least of half the sum of `diagonal[i] x[i]^2` under some rows.
 *
 * It begins at 0, the least of all. Each step takes in the row that the point breaks most and goes to the least point
 * on the rows that are held. A row that would have to pull it over its bound lets go on the way, so the multipliers
 * always prove that no other point of the held rows is less. Each step makes the least greater, so no set of rows
 * comes back and the steps end. Where a row can only be met by moving others that cannot give way, no point keeps
 * all of them.
 *
 * @param diagonal Weights above 0.
 * @param rows Amounts of order one, each with the bounds between which it stays.
 * @returns The only least point, `none` where the rows contradict each other, or `undecided` where rounding keeps
 *   the steps from an end.
 * @reference Goldfarb and Idnani, A Numerically Stable Dual Method for Solving Strictly Convex Quadratic Programs,
 *   Mathematical Programming 27, 1983.
 */
export function leastUnderRows(
  diagonal: readonly number[],
  rows: readonly IAutoMovieQuadraticRow[],
): readonly number[] | "none" | "undecided" {
  const size: number = diagonal.length;
  /** Unknowns over the root of their weight, in which the goal is a plain distance. */
  const roots: readonly number[] = diagonal.map(
    (weight) => 1 / Math.sqrt(weight),
  );
  const lengths: readonly number[] = rows.map(({ indices, weights }) =>
    Math.sqrt(
      indices.reduce(
        (sum, index, at) => sum + weights[at]! * weights[at]! / diagonal[index]!,
        0,
      ),
    ),
  );
  const factor: AutoMovieGeometryDenseLinearAlgebraOperations.IIncrementalLdlFactor = AutoMovieGeometryDenseLinearAlgebraOperations.prepareIncrementalLdl({
    maxDimension: size,
  });
  const held: IHeldRow[] = [];
  const directions: Float64Array[] = [];
  const multipliers: number[] = [];
  const taken: Uint8Array = new Uint8Array(rows.length);
  const point: number[] = diagonal.map(() => 0);

  for (
    let changes: number = 0;
    changes <= CHANGES * (rows.length +
    size);
    ++changes
  ) {
    const apart: Float64Array | null = factor.singularDirection();
    if (apart) {
      // The newest row says what the others say already, so only where one of them gives way it can be met.
      const { side } = held[held.length - 1]!;
      if (side * apart[apart.length -
        1]! < 0)
        for (const at of apart.keys())
        apart[at] =
        -apart[at]!;
      if (!giveWay(apart, true)) return "none";
      continue;
    }
    const wanted: Float64Array = factor.solve(held.map(({ bound }) => -bound))!;
    if (giveWay(wanted, false)) continue;
    for (const [at, multiplier] of wanted.entries())
      multipliers[at] =
      multiplier;
    point.fill(0);
    for (const [at, direction] of directions.entries())
      for (let index: number = 0; index < size; ++index)
        point[index]! -= multipliers[at]! * direction[index]!;
    for (let index: number = 0; index < size; ++index)
      point[index]! *= roots[index]!;

    let worst: number = ROUNDING;
    let next: IHeldRow | null = null;
    for (const [row, { indices, weights, lower, upper }] of rows.entries()) {
      if (taken[row]) continue;
      let amount: number = 0;
      for (let at: number = 0; at < indices.length; ++at)
        amount += weights[at]! * point[indices[at]!]!;
      const [over, under]: readonly [number, number] = [
        upper === null ? -Infinity : amount - upper,
        lower === null ? -Infinity : lower - amount,
      ];
      const passed: number = Math.max(over, under);
      if (passed <= worst) continue;
      worst = passed;
      const side: 1 | -1 = over >= under ? 1 : -1;
      next =
        { row, side, bound: (side === 1 ? upper! : lower!) / lengths[row]!, even: lower === upper };
    }
    if (!next) return point;
    if (lengths[next.row] === 0) return "none";
    hold(next);
  }
  return "undecided";

  function hold(next: IHeldRow): void {
    const { indices, weights } = rows[next.row]!;
    const direction: Float64Array = new Float64Array(size);
    for (const [at, index] of indices.entries())
      direction[index] =
        direction[index]! + (weights[at]! *
        roots[index]!) / lengths[next.row]!;
    factor.addRow(direction);
    held.push(next);
    directions.push(direction);
    multipliers.push(0);
    taken[next.row] = 1;
  }

  /** Go toward other multipliers until the first one is 0 that may not turn, and let its row go. */
  function giveWay(toward: Float64Array, endless: boolean): boolean {
    let least: number = Infinity;
    let blocking: number = -1;
    for (const [at, { side, even }] of held.entries()) {
      const goal: number = side * toward[at]!;
      if (even || goal >= -(endless ? DEPENDENT : 0)) continue;
      const from: number = side * multipliers[at]!;
      const part: number = endless ? from / -goal : from / (from - goal);
      if (part >= least) continue;
      least = part;
      blocking = at;
    }
    if (blocking < 0) return false;
    for (let at: number = 0; at < held.length; ++at)
      multipliers[at] =
        multipliers[at]! + least * (endless ? toward[at]! : toward[at]! - multipliers[at]!);
    taken[held[blocking]!.row] = 0;
    factor.removeRow(blocking);
    for (const kept of [held, directions, multipliers])
      kept.splice(blocking, 1);
    return true;
  }
}

/** A row that holds the answer at one of its bounds. */
interface IHeldRow {
  readonly row: number;

  /** 1 at its greatest amount, -1 at its least. */
  readonly side: 1 | -1;

  /** That bound over the length of the row. */
  readonly bound: number;

  /** Whether both bounds are one, so that it never lets go. */
  readonly even: boolean;
}

/** Part of an amount of order one that a sum over a few dozen corners rounds, with room for the steps before it. */
const ROUNDING: number = 1e-11;

/** Part of a row of length 1 by which rounding alone makes it lean on another one. */
const DEPENDENT: number = 1e-11;

/** Changes for each row and unknown after which rounding must be what keeps the steps from an end. */
const CHANGES: number = 4;
