import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IStructuredRank } from "./IStructuredRank";
import { RANKED_LIMITS } from "./RANKED_LIMITS";

/**
 * Serve ranks whose rows differ far in length.
 *
 * All rows of a rank share one scale and one softness, so beside a far longer row the softness
 * outweighs a short one and leaves it as it is. Served after the long ones, the short rows have
 * a scale of their own. That answer is off only where long and short rows are in conflict,
 * because then the long ones have to give way a little too. So the ranks are served once more
 * as they are, counted from that answer. The long rows then take their part, and the softness
 * has nothing left to hold back in the short ones.
 *
 * A short row on its own is met at any cost, even where its slope is no more than the rounding
 * of a longer one. So in the first answer it asks only for what it may not miss. It gets half
 * of `miss`, and the softness keeps the other half.
 *
 * The first rank is never parted, since each of its rows has a scale of its own. A damped
 * preference is not parted either, and it takes its one step in the first answer.
 *
 * @param solve Serves ranks whose rows lie near each other in length.
 * @reference [Van Loan 1985](https://doi.org/10.1137/0722051): weighting tends to equality constraints.
 */
export function serveByLength<
  Props extends { readonly ranks: readonly IStructuredRank[]; readonly weights: Float64Array; readonly miss?: number; readonly rounds: number },
>(
  props: Props,
  solve: (props: Props) => AutoMovieKinematicsRankedProgram.IStep,
): AutoMovieKinematicsRankedProgram.IStep {
  const { ranks, weights, miss = 0 } = props;
  if (ranks.length <= 1) return solve(props);
  let maySplit: boolean = false;
  for (let place: number = 1; place < ranks.length; ++place) {
    const rank: IStructuredRank = ranks[place]!;
    if (!isDamped(rank) && rank.lower.length > 1) {
      maySplit = true;
      break;
    }
  }
  if (!maySplit) return solve(props);
  const roots: Float64Array = weights.map(Math.sqrt);
  let original: Map<IStructuredRank, readonly number[]> | undefined;
  let parted: (readonly IStructuredRank[])[] | undefined;
  for (let place: number = 1; place < ranks.length; ++place) {
    const rank: IStructuredRank = ranks[place]!;
    if (isDamped(rank) || rank.lower.length <= 1) continue;
    original ??= new Map();
    const pieces: readonly IStructuredRank[] = partRank(rank, roots, miss / 2, original);
    if (pieces.length === 1) continue;
    if (parted === undefined) {
      parted = new Array<readonly IStructuredRank[]>(ranks.length);
      for (let i: number = 0; i < ranks.length; ++i) parted[i] = [ranks[i]!];
    }
    parted[place] = pieces;
  }
  if (parted === undefined) return solve(props);

  const first: AutoMovieKinematicsRankedProgram.IStep = solve({
    ...props,
    ranks: parted.flat(),
  });
  // If all requests hold, the partition has the same feasible set and the
  // same shortest vector. Its pressures already balance the absolute step.
  // A solve about that vector would give only the pressure of the correction.
  if (first.stopped === "rounds" || (miss === 0 &&
    first.missed.every((rows) => rows.every((value) => Math.abs(value) <= RANKED_LIMITS.missed)))) {
    const active: Int32Array[] = [];
    const pressures: Float64Array[] = [];
    let part = 0;
    const missed = parted.map((pieces, rank) => {
      const spec = ranks[rank]!;
      const residual = new Float64Array(spec.lower.length);
      const loads = new Map<number, number>();
      for (const piece of pieces) {
        const order = original?.get(piece);
        for (const [index, row] of first.active[part]!.entries())
          loads.set(order?.[row] ?? row, first.pressures[part]?.[index] ?? 0);
        for (const [row, value] of first.missed[part]!.entries())
          residual[order?.[row] ?? row] = value;
        ++part;
      }
      if (miss !== 0 && pieces.length > 1)
        for (let row = 0; row < residual.length; ++row) {
          let value = 0;
          visitRow(spec, row, weights.length, (col, share) => { value += share * first.step[col]!; });
          residual[row] = value - Math.max(spec.lower[row]!, Math.min(spec.upper[row]!, value));
        }
      const held = Int32Array.from(loads.keys()).sort();
      active.push(held);
      if (first.pressures.length)
        pressures.push(Float64Array.from(held, (
        row,
      ) => loads.get(row)!));
      return residual;
    });
    return { ...first, missed, active, pressures };
  }
  const second: AutoMovieKinematicsRankedProgram.IStep = solve({
    ...props,
    rounds: props.rounds - first.rounds,
    ranks: ranks.map((rank) => countFrom(rank, first.step)),
  });
  let place: number = 0;
  return {
    ...second,
    step: second.step.map(
      (change: number, unknown: number): number => first.step[unknown]! + change,
    ),
    missed: second.missed.map(
      (own: Float64Array, rank: number): Float64Array => {
        const before: Float64Array = first.missed[place]!;
        place += parted[rank]!.length;
        return isDamped(ranks[rank]!) ? before : own;
      },
    ),
    rounds: first.rounds + second.rounds,
  };
}

function isDamped(rank: IStructuredRank): boolean {
  return rank.kind === "rows" && rank.damp !== undefined;
}

/**
 * Part the rows of a rank wherever no row lies between two far different lengths, the longest rows first.
 *
 * @param roots Square root of the weight of each unknown.
 * @param room What a row beside a far longer one may miss, in its own unit.
 */
function partRank(
  rank: IStructuredRank,
  roots: Float64Array,
  room: number,
  original: Map<IStructuredRank, readonly number[]>,
): readonly IStructuredRank[] {
  const lengths: Float64Array = rank.lower.map((
    _: number,
    row: number,
  ): number => {
    let peak: number = 0;
    visitRow(rank, row, roots.length, (
      unknown: number,
      share: number,
    ): void => {
      peak = Math.max(peak, Math.abs(share) / roots[unknown]!);
    });
    return peak * Math.sqrt((rank.kind === "room" ? null : rank.weights)?.[row] ?? 1);
  });
  // A row that changes with nothing, or weighs nothing, asks nothing of the step.
  const order: number[] = [...lengths.keys()].sort(
    (a: number, b: number): number => lengths[b]! - lengths[a]! || a - b,
  );
  const groups: number[][] = [];
  let before: number = 0;
  for (const row of order) {
    const length: number = lengths[row]!;
    if (groups.length === 0 || (length > 0 &&
      length < APART * before))
      groups.push([]);
    groups.at(-1)!.push(row);
    if (length > 0) before = length;
  }
  return groups.length < 2
    ? [rank]
    : groups.map((rows, place) => {
        const part = takeRows(rank, rows, roots.length, place === 0 ? 0 : room);
        original.set(part, rows);
        return part;
      });
}

/** Some rows of a rank as a rank of their own, with room on both sides of their bounds. */
function takeRows(
  rank: IStructuredRank,
  rows: readonly number[],
  size: number,
  room: number,
): IStructuredRank {
  const pick = (values: Float64Array, more: number = 0): Float64Array =>
    Float64Array.from(rows, (row: number): number => values[row]! + more);
  return {
    kind: "rows",
    rows: rows.map((row: number): Float64Array => {
      const own: Float64Array = new Float64Array(size);
      visitRow(rank, row, size, (unknown: number, share: number): void => {
        own[unknown] = own[unknown]! + share;
      });
      return own;
    }),
    lower: pick(rank.lower, -room),
    upper: pick(rank.upper, room),
    weights: rank.kind === "room" || rank.weights === null
      ? null
      : pick(rank.weights),
  };
}

/** The same rank, with its bounds counted from a step. A damped one only keeps what that step gave it. */
function countFrom(rank: IStructuredRank, step: Float64Array): IStructuredRank {
  const values: Float64Array = rank.lower.map(
    (_: number, row: number): number => {
      let sum: number = 0;
      visitRow(
        rank,
        row,
        step.length,
        (unknown: number, share: number): void => {
          sum += share * step[unknown]!;
        },
      );
      return sum;
    },
  );
  const [lower, upper] = [rank.lower, rank.upper].map((bounds) =>
    bounds.map((bound: number, row: number): number => bound - values[row]!),
  ) as [Float64Array, Float64Array];
  if (rank.kind !== "rows" || rank.damp === undefined)
    return { ...rank, lower, upper };
  const { damp: _, ...kept } = rank;
  return {
    ...kept,
    lower: lower.map((bound: number): number => Math.min(bound, 0)),
    upper: upper.map((bound: number): number => Math.max(bound, 0)),
  };
}

/** Go through the shares of one row, whatever form its rank has. */
function visitRow(
  rank: IStructuredRank,
  row: number,
  size: number,
  visit: (unknown: number, share: number) => void,
): void {
  if (rank.kind === "room") {
    if (row < size) visit(row, 1);
    else for (const [unknown, share] of rank.lines[row -
      size]!)
      visit(unknown, share);
    return;
  }
  const [entries, from] = rank.kind === "rows"
    ? [rank.rows[row]!, 0]
    : [rank.matrix, size * row];
  for (let unknown: number = 0; unknown < size; ++unknown)
    visit(unknown, entries[from + unknown]!);
}

/**
 * Ratio of two lengths below which the shorter row is served after the longer one.
 *
 * One round of the softness leaves its size over the squared ratio undone. One count from the
 * parted answer leaves the squared ratio undone. Both are a thousandth at the fourth root of
 * the softness.
 */
const APART: number = Math.sqrt(Math.sqrt(RANKED_LIMITS.softness));
