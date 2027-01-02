import type {
  IAutoMovieResolvedFrame,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { bodyOfLink } from "../frame-owners/bodyOfLink";
import { massGroup } from "../frame-reading/massGroup";
import { connectedCoordinates } from "../least-work/connectedCoordinates";
import { lengthOf } from "../least-work/lengthOf";
import { takeStaged } from "../staged-answers/takeStaged";
import { framesOfAsk } from "../statement-measuring/framesOfAsk";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { closeIn } from "./closeIn";
import { compareMisses } from "./compareMisses";
import { comparePoses } from "./comparePoses";
import { decomposeDirections } from "./decomposeDirections";
import { findFalls } from "./findFalls";
import { fixedBends } from "./fixedBends";
import { listFree } from "./listFree";
import { movePose } from "./movePose";
import { pressWish } from "./pressWish";
import { pullSlope } from "./pullSlope";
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
 * The side is the one to which the slope falls, as a pose a hair beside a saddle has bent to it already. Where the
 * slope tells none it is the one toward the middle of the ranges as seen from this pose. Both count for all unknowns
 * at once, so the side does not depend on their order. An unknown without an end on either side has no
 * middle and prefers none. Directions that neither tells apart are added only where that
 * alone gives no better pose. Each of them goes to the positive side of the unknown that leads it,
 * and only there, where nothing else is stated, does the first one declared lead on a tie. Slope and
 * middle choose the side alone. How far the step goes tells the curve, by what is missed.
 *
 * A direction in which a range ends is none, and the unknown that ends there is held then. Where only the
 * length of one step keeps the wish, a slope is left. A pose a hair beside a saddle has one too, but it
 * gives next to nothing there. So such a pose is left only for one that misses less than the next step
 * along the slope promises.
 *
 * @param limit Greatest number of steps back to the rows that hold.
 * @param mirrored Whether directions that nothing tells apart go to the negative side, for whoever has found no
 *   pose behind the positive one.
 * @param proven Unattainable rows at this pose. Keep their achieved values while seeking another wish.
 * @reference [SciPy](https://github.com/scipy/scipy/blob/main/scipy/optimize/_trustregion_exact.py): where the slope vanishes, a step along the direction of least curvature.
 */
export function leaveSaddle(
  problem: IPoseProblem,
  state: IPoseState,
  limit: number,
  mirrored: boolean = false,
  proven?: ReadonlySet<IPoseRow>,
): ILeftSaddle {
  const { freedoms, ranks, findings } = problem;
  const { box, misses } = state;
  const stays: ILeftSaddle = { state: null, rounds: 0, promised: false };
  const pending = (row: IPoseRow, by: number): boolean =>
    !row.implied && !proven?.has(row) && Math.abs(rowError(row)) > by;
  const missed = (by: number): number => misses.findIndex(
    ({ most }, place) => most > by && (ranks[place]!.phase === 1 || ranks[place]!.phase === 2) &&
      (!proven || state.rows[place]!.some((row) => pending(row, by))),
  );
  const unmet: number = missed(1);
  const rank: number = unmet < 0 ? missed(MET) : unmet;
  if (rank < 0) return stays;
  const wish: readonly IPoseRow[] = state.rows[rank]!.filter((row) =>
    pending(row, MET),
  );
  const pressed = takeStaged(pressWish(problem, state, rank, wish), findings);
  if (pressed === null) return stays;

  const { room, stronger, program } = pressed;
  const size: number = freedoms.length;
  const steps: Float64Array = Float64Array.from(
    freedoms,
    ({ step }): number => step,
  );
  /** Whether an unknown that has gone its longest step has more room behind it. */
  const goesOn = (unknown: number): boolean =>
    (program.step[unknown]! < 0 ? -box.least[unknown]! : box.most[unknown]!) >
      steps[unknown]!;
  const roomRow = (row: number): IHeld => {
    const change: Float64Array = new Float64Array(size);
    if (row < size) change[row] = 1;
    else for (const [unknown, share] of room.lines[row - size]!)
      change[unknown] = change[unknown]! + share;
    return { row: null, change, goesOn: row < size && goesOn(row) };
  };
  const pressing: readonly IHeld[] = readHeld(size, [
    // One bound counts only while it presses. Else the pose may leave it to its other side.
    { rowAt: roomRow, all: false },
    ...stronger.map((rows) => ({ rowAt: (row: number): IHeld => ({ row: rows[row]!, change: rows[row]!.change, goesOn: false }), all: true })),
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
  for (const [index, { row }] of held.entries())
    if (row !== null) factors.set(row, -pulls[index]!);
  const holds: Set<string> = new Set();
  const shares: Map<string, number> = new Map();
  visitRows(state, (row, key): void => {
    const factor: number | undefined = factors.get(row);
    if (factor === undefined) return;
    if (factor !== 0) shares.set(key, factor);
    if (!wish.includes(row)) holds.add(key);
  });

  const bends: IBends | null = readBends(
    problem,
    state,
    shares,
    held.map(({ change }) => change),
    steps,
  );
  if (bends === null) return stays;
  // Where wishes of one rank contradict each other, each has a slope of its own, and leaving costs its square.
  for (const row of state.rows[rank]!) {
    if (row.lower !== row.upper && rowError(row) === 0) continue;
    const change: Float64Array = row.change.map(
      (share, unknown) => share * steps[unknown]!,
    );
    change.forEach((share: number, unknown: number): void => {
      if (share === 0) return;
      const own: Float64Array = bends.matrix[unknown]!;
      change.forEach((other: number, column: number): void => {
        own[column] = own[column]! + row.weight * share * other;
      });
    });
  }
  const fixed: Set<number> = new Set(bends.fixed);
  const lacks: number = wish.reduce(
    (sum: number, row): number => sum + row.weight * rowError(row) * rowError(row),
    0,
  );
  /** Whether a fall by so much would count. */
  const counts = (fall: number): boolean => compareMisses([{ most: 0, sum: lacks - fall }], [{ most: 0, sum: lacks }], 0) >
    0;
  /** How far a direction goes, at most one longest step, and what ends it. */
  const roomOf = (
    way: Float64Array,
  ): { readonly far: number; readonly by: number } => {
    let far: number = 1;
    let by: number = -1;
    way.forEach((share: number, unknown: number): void => {
      if (Math.abs(share) <= FREE) return;
      const left: number = (share > 0 ? box.most[unknown]! : -box.least[unknown]!) / (steps[unknown]! * Math.abs(share));
      if (left < far) [far, by] = [left, unknown];
    });
    return { far, by };
  };
  const fallOf = (way: Float64Array): number => -way.reduce((
    sum: number,
    share: number,
    row: number,
  ): number =>
    sum + share * bends.matrix[row]!.reduce((
      all: number,
      bend: number,
      column: number,
    ): number => all + bend * way[column]!, 0), 0);

  const prefers: Float64Array = Float64Array.from(steps, (
    step: number,
    unknown: number,
  ): number => {
    const [least, most] = [box.least[unknown]!, box.most[unknown]!];
    // Without an end on either side there is no middle, so nothing is preferred.
    if (least === -Infinity && most === Infinity) return 0;
    const middle: number = Math.max(-1, Math.min(1, (least + most) / (2 * step)));
    return Math.abs(middle) > FREE ? middle : 0;
  });
  // The slope over the curve is how far the pose lies beside the saddle, in longest steps.
  const sharpest: number = bends.matrix.reduce(
    (most, row) =>
      row.reduce((all, bend) => Math.max(all, Math.abs(bend)), most),
    0,
  );
  if (sharpest === 0) return stays;
  const falls: Float64Array = slope.map((one) => -one / sharpest);
  for (;;) {
    const units: readonly Float64Array[] = [...fixed].map((unknown) => {
      const unit: Float64Array = new Float64Array(size);
      unit[unknown] = 1;
      return unit;
    });
    const { preferred, others } = findFalls(
      [...held.map(({ change }) => change), ...units],
      bends.matrix,
      [falls, prefers],
      FREE,
      counts,
    );
    const ends: number[] = [];
    const opens = (way: Float64Array): boolean => {
      const { far, by } = roomOf(way);
      if (counts(fallOf(way) * far * far)) return true;
      ends.push(by);
      return false;
    };
    const ways: Float64Array[] = preferred !== null && opens(preferred)
      ? [preferred]
      : [];
    const all: Float64Array = Float64Array.from(
      ways[0] ?? new Float64Array(size),
    );
    let more: boolean = false;
    let even: boolean = false;
    for (const { lead, way } of others) {
      const back: Float64Array = way.map((share) => -share);
      const open = (prefers[lead]! > 0 || (prefers[lead] === 0 && !mirrored) ? [way, back] : [back, way]).find(
        opens,
      );
      if (open === undefined) continue;
      more = true;
      even ||= prefers[lead] === 0;
      open.forEach((share: number, unknown: number): void => {
        all[unknown] = all[unknown]! + share;
      });
    }
    if (more) ways.push(all);
    if (ways.length > 0) {
      const { way, ...left } = goAlong(ways);
      return { ...left, even: even && way === all };
    }
    const before: number = fixed.size;
    for (const unknown of ends) if (unknown >= 0) fixed.add(unknown);
    if (fixed.size === before) return stays;
  }

  /** How far a way goes until its curve ends the miss, at most one longest step. */
  function farOf(way: Float64Array): number {
    return Math.min(roomOf(way).far, Math.sqrt((2 * lacks) / fallOf(way)));
  }

  /** Go as far as the curve needs to end the miss, or a half of it while no way gives a better pose than the slope. */
  function goAlong(
    ways: readonly Float64Array[],
  ): ILeftSaddle & { readonly way?: Float64Array } {
    // What the next step still gets where a slope leads on.
    const sloped: number = leads
      ? wish.reduce((sum: number, { weight }, index: number): number =>
          sum - weight * program.missed.at(-1)![index]! * program.missed.at(-1)![index]!, lacks)
      : 0;
    let rounds: number = 0;
    for (let part: number = 1;; part /= 2) {
      let promises: boolean = false;
      for (const way of ways) {
        const fall: number = fallOf(way);
        const far: number = part * farOf(way);
        if (fall * far * far <= sloped || !counts(fall * far * far)) continue;
        promises = true;
        const moved: IPoseState = readState(
          problem,
          movePose(
            problem,
            state.pose,
            way.map((share, unknown) => far * share * steps[unknown]!),
          ),
          undefined,
          true,
        );
        // The rows that hold follow a curve of their own, so the straight way has left them.
        const back = closeIn(
          problem,
          moved,
          (key) => !holds.has(key),
          1,
          limit - rounds,
        );
        rounds += back.rounds;
        if (
          comparePoses(back.state, state, 0) &&
          back.state.misses[rank]!.sum < misses[rank]!.sum - sloped
        )
          return { state: back.state, rounds, promised: true, way };
        if (rounds >= limit) return { state: null, rounds, promised: true };
      }
      if (!promises)
        return part === 1 ? stays : { state: null, rounds, promised: true };
    }
  }
}

/** Part of the greatest one below which a pull, a share or a row's own length counts as rounding. */
const FREE: number = 1e-6;

/** Radians or metres over which a slope is compared. The third derivative is off by as large a part. */
const APART: number = 1e-5;

/** What was found beyond a saddle. */
interface ILeftSaddle {
  /** A pose that misses less, or `null`. */
  readonly state: IPoseState | null;

  /** Steps that were asked. */
  readonly rounds: number;

  /** Whether the curvature promised one. */
  readonly promised: boolean;

  /** Whether nothing told the side of a direction, so that the other one is as good. Absent, not. */
  readonly even?: boolean;
}

/** How the slope of what is missed changes with the unknowns. */
interface IBends {
  /** Second derivatives along the ways that no row holds, with each unknown counted in its longest step. */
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
  asked: readonly { readonly rowAt: (row: number) => IHeld; readonly all: boolean }[],
  { active, pressures }: { readonly active: readonly Int32Array[]; readonly pressures: readonly Float64Array[] },
): readonly IHeld[] {
  const items: (readonly { readonly one: IHeld; readonly pull: number }[])[] = asked.map(
    ({ rowAt }, rank: number) =>
      Array.from(active[rank]!, (row: number, place: number) => {
        const one: IHeld = rowAt(row);
        return { one, pull: Math.abs(pressures[rank]![place]!) * lengthOf(one.change) };
      }),
  );
  let greatest: number = 0;
  for (const list of items)
    for (const { pull } of list)
      if (pull > greatest) greatest = pull;
  const held: IHeld[] = [];
  for (let rank: number = 0; rank < asked.length; ++rank) {
    const { all } = asked[rank]!;
    for (const { one, pull } of items[rank]!)
      if ((all || pull > FREE * greatest) && one.change.length === size && lengthOf(one.change) > 0)
        held.push(one);
  }
  return held;
}

/**
 * Share a slope out among the rows that hold it, so that their pulls are least in square.
 *
 * Where more rows hold than the slope needs, as below a body on four legs, a program leaves
 * all of it to some of them. Then only these would seem to be under load.
 *
 * @returns Factor of each row.
 */
function shareOut(
  held: readonly IHeld[],
  slope: Float64Array,
): readonly number[] {
  if (held.length === 0) return [];
  const { singularValues, leftColumns, rightColumns }: IAutoMovieSingularDecomposition = decomposeDirections(
    held.map(({ change }) => change),
  );
  const parts: readonly number[] = singularValues.map((value, index) => (value > FREE * singularValues[0]!
    ? rightColumns[index]!.reduce((
      sum: number,
      share: number,
      unknown: number,
    ): number => sum + share * slope[unknown]!, 0) / value
    : 0));
  return held.map(({ change }, row) =>
    parts.reduce((sum: number, part: number, index: number): number => sum + part * (leftColumns[index]?.[row] ?? 0), 0) / lengthOf(change));
}

/**
 * Compare the slope of all pulling rows beside the pose with that at it.
 *
 * A fall is sought only along the ways that no row holds. Each reading beside the pose tells the curve along one
 * way. A slide moves its tip in a straight line but the distance to another tip can curve even
 * without a turn. Read all free directions when the fixed-frame formula does not apply.
 *
 * @param shares Factor of each row that pulls, by its name.
 * @param held Rows that keep their value, with each unknown counted in its longest step.
 */
function readBends(
  problem: IPoseProblem,
  state: IPoseState,
  shares: ReadonlyMap<string, number>,
  held: readonly Float64Array[],
  steps: Float64Array,
): IBends | null {
  const { freedoms } = problem;
  const size: number = freedoms.length;
  const pulls = new Map<IPoseRow, number>();
  const rowKeys = new Map<IPoseRow, string>();
  visitRows(state, (row, key) => {
    const share = shares.get(key);
    if (share !== undefined) {
      pulls.set(row, share);
      rowKeys.set(row, key);
    }
  });
  if (pulls.size !== shares.size) return null;

  const { least, most } = state.box;
  const [fixed, open]: [number[], number[]] = [[], []];
  for (let unknown: number = 0; unknown < size; ++unknown)
    if (most[unknown]! >= 2 * APART || least[unknown]! <= -2 * APART)
      open.push(unknown);
    else fixed.push(unknown);
  const { matrix, numeric: numericPulls } = fixedBends(problem, state, pulls, steps);
  if (numericPulls.size === 0) return { matrix, fixed };
  const numericShares = new Map<string, number>();
  let needsPair: boolean = false;
  for (const [row, share] of numericPulls) {
    numericShares.set(rowKeys.get(row)!, share);
    if (row.pair !== -1) needsPair = true;
  }

  const activeMask: Uint8Array | null = activePullUnknowns(problem, numericPulls);
  const activeOpen: readonly number[] =
    activeMask === null
      ? open
      : open.filter((unknown) => activeMask[unknown] === 1);
  if (activeOpen.length === 0) return { matrix, fixed };

  const here: Float64Array = new Float64Array(size);
  for (const [row, share] of numericPulls) {
    const { change } = row;
    for (let unknown: number = 0; unknown < size; ++unknown) {
      const one: number = change[unknown]!;
      if (one !== 0) here[unknown] = here[unknown]! + share * one;
    }
  }
  const slopeAt = (at: Pick<IPoseState, "rows">): Float64Array | null => {
    const slope: Float64Array = new Float64Array(size);
    let found: number = 0;
    visitRows(at, ({ change }, key): void => {
      const share: number | undefined = numericShares.get(key);
      if (share === undefined) return;
      ++found;
      change.forEach((one: number, unknown: number): void => {
        slope[unknown] = slope[unknown]! + share * one;
      });
    });
    return found === numericShares.size ? slope : null;
  };
  const unitOf = (unknown: number): Float64Array => {
    const unit: Float64Array = new Float64Array(size);
    unit[unknown] = 1;
    return unit;
  };

  const partial = pullSlope(problem, numericPulls);
  const readAt = (step: Float64Array): Float64Array | null => {
    const pose = movePose(problem, state.pose, step);
    return partial === null
      ? slopeAt(readState(problem, pose, undefined, needsPair ? true : "nonPairSlopes"))
      : partial(pose);
  };
  let inside: { readonly step: Float64Array; readonly slope: Float64Array | null } | undefined;
  /** How the slope changes along a way, all unknowns counted in their longest steps. */
  const bendAlong = (
    way: readonly number[] | Float64Array,
  ): Float64Array | null => {
    let longest: number = 0;
    for (let unknown: number = 0; unknown < size; ++unknown)
      longest = Math.max(longest, Math.abs(way[unknown]!) * steps[unknown]!);
    const far: number = APART / longest;
    const step: Float64Array = Float64Array.from(
      way,
      (share, unknown) => far * share * steps[unknown]!,
    );
    const side: number = [1, -1].find((sign) =>
      step.every((by, unknown) => sign * by <= most[unknown]! && sign * by >= least[unknown]!)) ?? 0;
    // A way that leaves one range forward and another one backward is read from a pose inside of both.
    if (side === 0)
      inside ??= ((from: Float64Array) => ({ step: from, slope: readAt(from) }))(Float64Array.from(steps, (
        _,
        unknown,
      ) =>
        (activeMask !== null && activeMask[unknown] === 0
          ? 0
          : most[unknown]! < APART
            ? -APART
            : least[unknown]! > -APART
              ? APART
              : 0)));
    const from: Float64Array | null = side === 0 ? inside!.slope : here;
    const beside: Float64Array | null = readAt(
      side === 0
        ? step.map((by, unknown) => by + inside!.step[unknown]!)
        : step.map((by) => side * by),
    );
    if (from === null || beside === null) return null;
    return beside.map(
      (slope, unknown) => ((slope - from[unknown]!) / ((side || 1) * far)) * steps[unknown]!,
    );
  };

  const free = listFree([...held, ...fixed.map(unitOf)], size, FREE);
  const activeFree: readonly (readonly number[] | Float64Array)[] =
    activeMask === null
      ? free
      : orthonormalActive(free, activeOpen, size, FREE);
  if (activeFree.length === 0) return { matrix, fixed };
  if (activeFree.length < activeOpen.length) {
    const bends: Float64Array[] = [];
    for (const way of activeFree) {
      const bend: Float64Array | null = bendAlong(way);
      if (bend === null) return null;
      bends.push(bend);
    }
    // Two ways are told twice, which cancels what the order of two turns of a root leaves.
    const between = (one: number, other: number): number => {
      let sum: number = 0;
      const bOne = bends[one]!;
      const bOther = bends[other]!;
      const fOne = activeFree[one]!;
      const fOther = activeFree[other]!;
      for (let i: number = 0; i < activeOpen.length; ++i) {
        const u: number = activeOpen[i]!;
        sum += (bOne[u]! * fOther[u]! + bOther[u]! * fOne[u]!) / 2;
      }
      return sum;
    };
    // Project one row at a time within the active subspace.
    const projected = new Float64Array(size);
    for (let one = 0; one < activeFree.length; ++one) {
      projected.fill(0);
      for (let other = 0; other < activeFree.length; ++other) {
        const bend = between(one, other);
        const fOther = activeFree[other]!;
        for (let i: number = 0; i < activeOpen.length; ++i) {
          const col: number = activeOpen[i]!;
          projected[col]! += bend * fOther[col]!;
        }
      }
      const fOne = activeFree[one]!;
      for (let i: number = 0; i < activeOpen.length; ++i) {
        const unknown: number = activeOpen[i]!;
        const part: number = fOne[unknown]!;
        if (part === 0) continue;
        const row = matrix[unknown]!;
        for (let j: number = 0; j < activeOpen.length; ++j) {
          const col: number = activeOpen[j]!;
          row[col]! += part * projected[col]!;
        }
      }
    }
    return { matrix, fixed };
  }
  for (const unknown of activeOpen) {
    const bend: Float64Array | null = bendAlong(unitOf(unknown));
    if (bend === null) return null;
    for (const other of activeOpen) {
      // Both open directions contribute to the same symmetric entry.
      const part: number = bend[other]! / 2;
      matrix[unknown]![other] = matrix[unknown]![other]! + part;
      matrix[other]![unknown] = matrix[other]![unknown]! + part;
    }
  }
  return { matrix, fixed };
}

/**
 * Mark every unknown that structurally can affect any row in `pulls`, or `null` when a row's
 * dependency cannot be bounded to a subset of unknowns.
 */
function activePullUnknowns(
  { freedoms, bodies, bodyIndex, ground, props }: IPoseProblem,
  pulls: ReadonlyMap<IPoseRow, number>,
): Uint8Array | null {
  const mask = new Uint8Array(freedoms.length);
  const byBody: ReadonlyMap<number, IPoseProblem.IBody> =
    bodyIndex ?? new Map(bodies.map((one) => [one.body, one]));
  const markBody = (body: number): void => {
    const own = byBody.get(body);
    if (own === undefined) return;
    if (own.root) {
      for (let i: number = 0; i < 6; ++i) mask[own.first + i] = 1;
    }
    for (let c: number = 0; c < own.columns.length; ++c) {
      const u: number = own.columns[c]!;
      if (u >= 0) mask[u] = 1;
    }
  };
  const markCoupled = (own: IPoseProblem.IBody, seed: ReadonlySet<number>): void => {
    if (seed.size === 0 || own.rig.couplings.length === 0) return;
    for (const c of connectedCoordinates(own.rig, seed)) {
      const u: number = own.columns[c]!;
      if (u >= 0) mask[u] = 1;
    }
  };
  const markLinkAncestors = (body: number, link: number): void => {
    if (body < 0) return;
    const own = byBody.get(body);
    if (own === undefined) return;
    if (own.root) {
      for (let i: number = 0; i < 6; ++i) mask[own.first + i] = 1;
    }
    let coupled: Set<number> | undefined;
    for (let at: number = link; at > 0; at = own.rig.links[at]!.parent) {
      const { first, count } = own.rig.links[at]!;
      for (let offset: number = 0; offset < count; ++offset) {
        const coord: number = first + offset;
        const u: number = own.columns[coord]!;
        if (u >= 0) mask[u] = 1;
        if (own.rig.coordinates[coord]!.by !== null)
          (coupled ??= new Set()).add(coord);
      }
    }
    if (coupled !== undefined) markCoupled(own, coupled);
  };
  const markFrame = (frame: IAutoMovieResolvedFrame): void => {
    if (frame.type === "fixed") {
      markLinkAncestors(frame.body, frame.link);
      return;
    }
    if (frame.type === "loose") {
      markBody(frame.body);
      return;
    }
    if (
      frame.rule.type === "held" ||
      frame.rule.type === "delayed" ||
      frame.rule.type === "base"
    )
      return;
    if (frame.rule.type === "mass") {
      for (const body of frame.bodies) markBody(body);
      for (const body of massGroup(ground.placing.relations, frame.bodies))
        markBody(body);
      return;
    }
    for (const sub of frame.of) markFrame(sub);
    for (const body of bodiesOfFrame(frame)) markBody(body);
  };
  for (const [row, share] of pulls) {
    if (share === 0) continue;
    if (row.pair >= 0) {
      const solids = props.solids;
      const entry = solids?.pairs[row.pair];
      if (!solids || !entry) return null;
      const bodyA: number = bodyOfLink(solids.first, entry.pair.a);
      const bodyB: number = bodyOfLink(solids.first, entry.pair.b);
      if (bodyA >= 0 && solids.first[bodyA]! >= 0)
        markLinkAncestors(bodyA, entry.pair.a - solids.first[bodyA]!);
      if (bodyB >= 0 && solids.first[bodyB]! >= 0)
        markLinkAncestors(bodyB, entry.pair.b - solids.first[bodyB]!);
      continue;
    }
    if (!row.ask || row.implied || row.limit !== null) return null;
    const { ask } = row;
    const markUse = (body: number, coordinates: readonly number[] | Int32Array): void => {
      const own = byBody.get(body);
      if (own === undefined) return;
      const seed: Set<number> = new Set();
      for (let i: number = 0; i < coordinates.length; ++i) {
        const coord: number = coordinates[i]!;
        const u: number = own.columns[coord]!;
        if (u >= 0) mask[u] = 1;
        if (own.rig.couplings.length > 0) seed.add(coord);
      }
      if (seed.size > 0) markCoupled(own, seed);
    };
    if (ask.type === "values") {
      for (const { use } of ask.values) markUse(use.body, use.coordinates);
      continue;
    }
    if (ask.type === "comfort") {
      markUse(ask.body, ask.uses.map(({ coordinate }) => coordinate));
      continue;
    }
    if (ask.type === "tie" || ask.type === "solids") return null;
    if (ask.type === "measure" && ask.reader.type === "coordinate") {
      markUse(ask.reader.use.body, ask.reader.use.coordinates);
      continue;
    }
    for (const frame of framesOfAsk(ask)) markFrame(frame);
  }
  return mask;
}

/** Orthonormal basis of the projections of `free` onto `activeOpen`, supported only on `activeOpen`. */
function orthonormalActive(
  free: readonly (readonly number[])[],
  activeOpen: readonly number[],
  size: number,
  rounding: number,
): readonly Float64Array[] {
  const basis: Float64Array[] = [];
  for (let i: number = 0; i < free.length && basis.length < activeOpen.length; ++i) {
    const source = free[i]!;
    const vec = new Float64Array(size);
    let norm2: number = 0;
    for (let k: number = 0; k < activeOpen.length; ++k) {
      const u: number = activeOpen[k]!;
      const v: number = source[u]!;
      vec[u] = v;
      norm2 += v * v;
    }
    if (norm2 <= rounding * rounding) continue;
    // Two-pass modified Gram-Schmidt keeps orthogonality accurate near rounding.
    for (let pass: number = 0; pass < 2; ++pass) {
      for (let b: number = 0; b < basis.length; ++b) {
        const prev = basis[b]!;
        let dot: number = 0;
        for (let k: number = 0; k < activeOpen.length; ++k) {
          const u: number = activeOpen[k]!;
          dot += vec[u]! * prev[u]!;
        }
        if (dot === 0) continue;
        for (let k: number = 0; k < activeOpen.length; ++k) {
          const u: number = activeOpen[k]!;
          vec[u] = vec[u]! - dot * prev[u]!;
        }
      }
    }
    let rem2: number = 0;
    for (let k: number = 0; k < activeOpen.length; ++k) {
      const u: number = activeOpen[k]!;
      rem2 += vec[u]! * vec[u]!;
    }
    if (rem2 <= rounding * rounding) continue;
    const inv: number = 1 / Math.sqrt(rem2);
    for (let k: number = 0; k < activeOpen.length; ++k) {
      const u: number = activeOpen[k]!;
      vec[u] = vec[u]! * inv;
    }
    basis.push(vec);
  }
  return basis;
}
