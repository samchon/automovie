import type { IAutoMovieSingularDecomposition } from "@automovie/interface";

import { lengthOf } from "../least-work/lengthOf";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { closeIn } from "./closeIn";
import { compareMisses } from "./compareMisses";
import { comparePoses } from "./comparePoses";
import { decomposeDirections } from "./decomposeDirections";
import { findFalls } from "./findFalls";
import { movePose } from "./movePose";
import { pressWish } from "./pressWish";
import { readState } from "./readState";
import { rowError } from "./rowError";
import { visitRows } from "./visitRows";

/**
 * Leave a pose whose missed wish has no slope any more but still curves toward its goal.
 *
 * At full stretch the length of a chain does not change with any of its turns, so slopes alone
 * take such a pose for the nearest one. Whether it is tells the second derivative of what is
 * missed, together with what the rows pull that hold it back, along the directions in which
 * these rows leave the pose free. Where it falls along one of them the pose is a saddle, and a
 * step to either side of it misses less.
 *
 * The side is the one toward the middle of the ranges as seen from this pose, for all unknowns at
 * once, so it does not depend on their order. An unknown without an end on either side has no
 * middle and prefers none. Directions that the ranges do not tell apart are added only where that
 * alone gives no better pose. Each of them goes to the positive side of the unknown that leads it,
 * and only there, where nothing else is stated, does the first one declared lead on a tie. The
 * middle chooses the side alone. How far the step goes tells the curve, by what is missed.
 *
 * A direction in which a range ends is none, and the unknown that ends there is held then. Where only the
 * length of one step keeps the wish, a slope is left. A pose a hair beside a saddle has one too, but it
 * gives next to nothing there. So such a pose is left only along a way whose curve gives more than its slope.
 *
 * @param limit Greatest number of steps back to the rows that hold.
 * @reference [SciPy](https://github.com/scipy/scipy/blob/main/scipy/optimize/_trustregion_exact.py): where the slope vanishes, a step along the direction of least curvature.
 */
export function leaveSaddle(
  problem: IPoseProblem,
  state: IPoseState,
  limit: number,
): ILeftSaddle {
  const { freedoms, ranks, findings } = problem;
  const { box, misses } = state;
  const stays: ILeftSaddle = { state: null, rounds: 0, promised: false };
  const missed = (by: number): number => misses.findIndex(
    ({ most }, place: number): boolean => most > by && (ranks[place]!.phase === 1 || ranks[place]!.phase === 2),
  );
  const unmet: number = missed(1);
  const rank: number = unmet < 0 ? missed(MET) : unmet;
  if (rank < 0) return stays;
  const wish: readonly IPoseRow[] = state.rows[rank]!.filter((row) => Math.abs(rowError(row)) > MET);
  const pressed = takeStaged(pressWish(problem, state, rank, wish), findings);
  if (pressed === null) return stays;

  const { room, stronger, program } = pressed;
  const size: number = freedoms.length;
  const steps: Float64Array = Float64Array.from(freedoms, ({ step }): number => step);
  /** Whether an unknown that has gone its longest step has more room behind it. */
  const goesOn = (unknown: number): boolean =>
    (program.step[unknown]! < 0 ? -box.least[unknown]! : box.most[unknown]!) > steps[unknown]!;
  const pressing: readonly IHeld[] = readHeld(size, [
    // One bound counts only while it presses. Else the pose may leave it to its other side.
    { rows: Array.from({ length: room.lower.length }, (_, row) => ({ row: null, change: room.matrix.subarray(size * row, size * (row + 1)), goesOn: row < size && goesOn(row) })), all: false },
    ...stronger.map((rows) => ({ rows: rows.map((row) => ({ row, change: row.change, goesOn: false })), all: true })),
  ], program).map((one) => ({ ...one, change: one.change.map((share, unknown) => share * steps[unknown]!) }));
  // Where only the length of one step ends the way, a slope still leads on, and holds nothing back.
  const held: readonly IHeld[] = pressing.filter((one) => !one.goesOn);
  const leads: boolean = held.length < pressing.length;
  const slope: Float64Array = new Float64Array(size);
  const factors: Map<IPoseRow, number> = new Map();
  for (const [index, row] of wish.entries()) {
    const factor: number = row.weight * program.missed.at(-1)![index]!;
    factors.set(row, factor);
    row.change.forEach((share: number, unknown: number): void => {
      slope[unknown] = slope[unknown]! + factor * share * steps[unknown]!;
    });
  }
  const pulls: readonly number[] = shareOut(held, slope);
  for (const [index, { row }] of held.entries()) if (row !== null) factors.set(row, -pulls[index]!);
  const holds: Set<string> = new Set();
  const shares: Map<string, number> = new Map();
  visitRows(state, (row, key): void => {
    const factor: number | undefined = factors.get(row);
    if (factor === undefined) return;
    if (factor !== 0) shares.set(key, factor);
    if (!wish.includes(row)) holds.add(key);
  });

  const bends: IBends | null = readBends(problem, state, shares, steps);
  if (bends === null) return stays;
  // Where wishes of one rank contradict each other, each has a slope of its own, and leaving costs its square.
  for (const row of state.rows[rank]!) {
    if (row.lower !== row.upper && rowError(row) === 0) continue;
    const change: Float64Array = row.change.map((share, unknown) => share * steps[unknown]!);
    change.forEach((share: number, unknown: number): void => {
      if (share === 0) return;
      const own: Float64Array = bends.matrix[unknown]!;
      change.forEach((other: number, column: number): void => {
        own[column] = own[column]! + row.weight * share * other;
      });
    });
  }
  const fixed: Set<number> = new Set(bends.fixed);
  const lacks: number = wish.reduce((sum: number, row): number => sum + row.weight * rowError(row) * rowError(row), 0);
  /** Whether a fall by so much would count. */
  const counts = (fall: number): boolean => compareMisses([{ most: 0, sum: lacks - fall }], [{ most: 0, sum: lacks }], 0) > 0;
  /** How far a direction goes, at most one longest step, and what ends it. */
  const roomOf = (way: Float64Array): { readonly far: number; readonly by: number } => {
    let far: number = 1;
    let by: number = -1;
    way.forEach((share: number, unknown: number): void => {
      if (Math.abs(share) <= FREE) return;
      const left: number = (share > 0 ? box.most[unknown]! : -box.least[unknown]!) / (steps[unknown]! * Math.abs(share));
      if (left < far) [far, by] = [left, unknown];
    });
    return { far, by };
  };
  const fallOf = (way: Float64Array): number => -way.reduce((sum: number, share: number, row: number): number =>
    sum + share * bends.matrix[row]!.reduce((all: number, bend: number, column: number): number => all + bend * way[column]!, 0), 0);

  const prefers: Float64Array = Float64Array.from(steps, (step: number, unknown: number): number => {
    const [least, most] = [box.least[unknown]!, box.most[unknown]!];
    // Without an end on either side there is no middle, so nothing is preferred.
    if (least === -Infinity && most === Infinity) return 0;
    const middle: number = Math.max(-1, Math.min(1, (least + most) / (2 * step)));
    return Math.abs(middle) > FREE ? middle : 0;
  });
  for (;;) {
    const units: readonly Float64Array[] = [...fixed].map((unknown) => {
      const unit: Float64Array = new Float64Array(size);
      unit[unknown] = 1;
      return unit;
    });
    const { preferred, others } = findFalls([...held.map(({ change }) => change), ...units], bends.matrix, prefers, FREE, counts);
    const ends: number[] = [];
    const opens = (way: Float64Array): boolean => {
      const { far, by } = roomOf(way);
      if (counts(fallOf(way) * far * far)) return true;
      ends.push(by);
      return false;
    };
    const ways: Float64Array[] = preferred !== null && opens(preferred) ? [preferred] : [];
    const all: Float64Array = Float64Array.from(ways[0] ?? new Float64Array(size));
    let more: boolean = false;
    for (const { lead, way } of others) {
      const back: Float64Array = way.map((share) => -share);
      const open = (prefers[lead]! >= 0 ? [way, back] : [back, way]).find(opens);
      if (open === undefined) continue;
      more = true;
      open.forEach((share: number, unknown: number): void => {
        all[unknown] = all[unknown]! + share;
      });
    }
    if (more) ways.push(all);
    if (ways.length > 0) {
      const curved: readonly Float64Array[] = leads ? ways.filter(curves) : ways;
      return curved.length > 0 ? goAlong(curved) : stays;
    }
    const before: number = fixed.size;
    for (const unknown of ends) if (unknown >= 0) fixed.add(unknown);
    if (fixed.size === before) return stays;
  }

  /** How far a way goes until its curve ends the miss, at most one longest step. */
  function farOf(way: Float64Array): number {
    return Math.min(roomOf(way).far, Math.sqrt((2 * lacks) / fallOf(way)));
  }

  /** Whether a way gets more from its curve than from the slope that is left, which the steps have followed already. */
  function curves(way: Float64Array): boolean {
    const along: number = way.reduce((sum: number, share: number, unknown: number): number => sum + share * slope[unknown]!, 0);
    return fallOf(way) * farOf(way) > 2 * Math.abs(along);
  }

  /** Go as far as the curve needs to end the miss, or a half of it while no way gives a better pose. */
  function goAlong(ways: readonly Float64Array[]): ILeftSaddle {
    let rounds: number = 0;
    for (let part: number = 1; ; part /= 2) {
      let promises: boolean = false;
      for (const way of ways) {
        const fall: number = fallOf(way);
        const far: number = part * farOf(way);
        if (!counts(fall * far * far)) continue;
        promises = true;
        const moved: IPoseState = readState(
          problem, movePose(problem, state.pose, way.map((share, unknown) => far * share * steps[unknown]!)), undefined, true,
        );
        // The rows that hold follow a curve of their own, so the straight way has left them.
        const back = closeIn(problem, moved, (key) => !holds.has(key), 1, limit - rounds);
        rounds += back.rounds;
        if (comparePoses(back.state, state, 0)) return { state: back.state, rounds, promised: true };
        if (rounds >= limit) return { state: null, rounds, promised: true };
      }
      if (!promises) return { state: null, rounds, promised: true };
    }
  }
}

/** Part of the greatest one below which a pull, a share or a row's own length counts as rounding. */
const FREE: number = 1e-6;

/** Radians of the turn over which a slope is compared. The third derivative is off by as large a part. */
const APART: number = 1e-5;

/** What was found beyond a saddle. */
interface ILeftSaddle {
  /** A pose that misses less, or `null`. */
  readonly state: IPoseState | null;

  /** Steps that were asked. */
  readonly rounds: number;

  /** Whether the curvature promised one. */
  readonly promised: boolean;
}

/** How the slope of what is missed changes with the unknowns. */
interface IBends {
  /** Second derivatives, with each unknown counted in its longest step. */
  readonly matrix: readonly Float64Array[];

  /** Unknowns that can go to neither side. */
  readonly fixed: readonly number[];
}

/** One row that holds, and how it changes with the unknowns. */
interface IHeld {
  /** The row of the pose, or `null` for a bound of the ranges. */
  readonly row: IPoseRow | null;

  /** Its change. */
  readonly change: Float64Array;

  /** Whether it is a bound of the step alone, so that a further step would go on. */
  readonly goesOn: boolean;
}

/** Read which rows hold the last rank of a program back. */
function readHeld(
  size: number,
  asked: readonly { readonly rows: readonly IHeld[]; readonly all: boolean }[],
  { active, pressures }: { readonly active: readonly Int32Array[]; readonly pressures: readonly Float64Array[] },
): readonly IHeld[] {
  const pullOf = (rank: number, place: number): number => Math.abs(pressures[rank]![place]!) * lengthOf(asked[rank]!.rows[active[rank]![place]!]!.change);
  const greatest: number = asked.reduce((most: number, _, rank: number): number =>
    active[rank]!.reduce((all: number, _row: number, place: number): number => Math.max(all, pullOf(rank, place)), most), 0);
  return asked.flatMap(({ rows, all }, rank: number): readonly IHeld[] =>
    Array.from(active[rank]!, (row: number, place: number) => ({ one: rows[row]!, presses: all || pullOf(rank, place) > FREE * greatest }))
      .filter(({ one, presses }) => presses && one.change.length === size && lengthOf(one.change) > 0)
      .map(({ one }) => one));
}

/**
 * Share a slope out among the rows that hold it, so that their pulls are least in square.
 *
 * Where more rows hold than the slope needs, as below a body on four legs, a program leaves
 * all of it to some of them. Then only these would seem to be under load.
 *
 * @returns Factor of each row.
 */
function shareOut(held: readonly IHeld[], slope: Float64Array): readonly number[] {
  if (held.length === 0) return [];
  const { singularValues, leftColumns, rightColumns }: IAutoMovieSingularDecomposition = decomposeDirections(held.map(({ change }) => change));
  const parts: readonly number[] = singularValues.map((value, index) => (value > FREE * singularValues[0]!
    ? rightColumns[index]!.reduce((sum: number, share: number, unknown: number): number => sum + share * slope[unknown]!, 0) / value
    : 0));
  return held.map(({ change }, row) =>
    parts.reduce((sum: number, part: number, index: number): number => sum + part * (leftColumns[index]?.[row] ?? 0), 0) / lengthOf(change));
}

/**
 * Compare the slope of all pulling rows beside the pose with that at it, turn by turn.
 *
 * Shifts and slides move everything along straight lines, so they curve only together with a
 * turn, and the slopes beside that turn tell it.
 *
 * @param shares Factor of each row that pulls, by its name.
 */
function readBends(
  problem: IPoseProblem,
  state: IPoseState,
  shares: ReadonlyMap<string, number>,
  steps: Float64Array,
): IBends | null {
  const { freedoms } = problem;
  const size: number = freedoms.length;
  const slopeAt = (at: IPoseState): Float64Array | null => {
    const slope: Float64Array = new Float64Array(size);
    let found: number = 0;
    visitRows(at, ({ change }, key): void => {
      const share: number | undefined = shares.get(key);
      if (share === undefined) return;
      ++found;
      change.forEach((one: number, unknown: number): void => {
        slope[unknown] = slope[unknown]! + share * one;
      });
    });
    return found === shares.size ? slope : null;
  };
  const here: Float64Array | null = slopeAt(state);
  if (here === null) return null;

  const { least, most } = state.box;
  const matrix: readonly Float64Array[] = Array.from({ length: size }, () => new Float64Array(size));
  const fixed: number[] = [];
  const turns = (unknown: number): boolean => freedoms[unknown]!.kind === "turn" || freedoms[unknown]!.kind === "spin";
  for (let unknown: number = 0; unknown < size; ++unknown) {
    const aside: number = most[unknown]! >= APART ? APART : least[unknown]! <= -APART ? -APART : 0;
    if (aside === 0) fixed.push(unknown);
    if (aside === 0 || !turns(unknown)) continue;
    const step: Float64Array = new Float64Array(size);
    step[unknown] = aside;
    const beside: Float64Array | null = slopeAt(readState(problem, movePose(problem, state.pose, step), undefined, true));
    if (beside === null) return null;
    for (let other: number = 0; other < size; ++other) {
      const bend: number = ((beside[other]! - here[other]!) / aside) * steps[unknown]! * steps[other]!;
      // Two turns are told twice, which cancels what the order of two turns of a root leaves.
      const part: number = turns(other) ? bend / 2 : bend;
      matrix[unknown]![other] = matrix[unknown]![other]! + part;
      matrix[other]![unknown] = matrix[other]![unknown]! + part;
    }
  }
  return { matrix, fixed };
}
