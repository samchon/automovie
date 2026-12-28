import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { IPoseMiss } from "./IPoseMiss";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { SETTLED } from "./SETTLED";
import { SMALL } from "./SMALL";
import { compareMisses } from "./compareMisses";
import { curveRows } from "./curveRows";
import { foldPins } from "./foldPins";
import { isBeyondRoot } from "./isBeyondRoot";
import { isMet } from "./isMet";
import { keyRows } from "./keyRows";
import { keyedDrive } from "./keyedDrive";
import { linesToward } from "./linesToward";
import { movePose } from "./movePose";
import { prepareBalance } from "./prepareBalance";
import { prepareSeries } from "./prepareSeries";
import { readState } from "./readState";
import { rowError } from "./rowError";

/**
 * Look for the pose that meets everything at once, with the least departure.
 *
 * As long as every wish can be met no rank gives way to another. Then all wishes are
 * equations of one small matrix. A range or a bounded wish that is passed joins them, and
 * leaves when it does not hold the pose back.
 *
 * A pose in which everything holds already and nothing is eased takes one step to the middle of what
 * it holds. The rates are found for that place, and beside it the curve through value and rate would
 * bend by more the nearer the next solved second is. A pose that stands there already comes back to
 * the last bit.
 *
 * Near the answer the steps fall by squares and need slopes alone. Where the rows pull hard on a pose that has gone
 * far from its begin, their curve changes the departure as much as its own cost does. Steps by the slopes alone then
 * fall evenly or swing from side to side, and such a step is taken again with this curve.
 *
 * Wishes within their tolerance can still have no pose in which nothing is missed, as with a chain that is a hair too
 * short. Then the weakest rank that is not met whole gives way, and what it misses counts with its curve. So the steps
 * end at the pose that misses least, for a chain at its full length. The stronger ranks stay equations, unless they
 * cannot be met whole either. Weaker wishes that the pose misses wait meanwhile, and pull only by the departure.
 *
 * With `spared` the pose is only a part of the way to another one, which counts its departure from the same begin. So
 * the part ends with the first pose that meets its wishes, and what is still to ease there is eased on the way.
 *
 * @param limit Greatest number of rounds.
 * @param share Rounds after which each further one has to halve the greatest miss. Absent, all of them.
 * @param from What the search missed where it began, or `null` where that stood in the contacts already. Absent, that of the start.
 * @reference [HomotopyContinuation.jl](https://github.com/JuliaHomotopyContinuation/HomotopyContinuation.jl/blob/main/src/tracking/state_and_options.jl): `newton_tol` ends the steps at each point of the way, and only the last point gets the further ones of `final_newton`.
 * @reference [Pfeiffer, Escande, Gergondet and Kheddar 2023](https://arxiv.org/abs/2303.04428): equation 15, the loads of the rows times their second derivatives beside the cost of the step.
 * @reference [Simbody](https://github.com/simbody/simbody): `projectQ` with `ForceProjection`, one step also where the error is allowed already, and the speeds projected at the place it gives.
 */
export function tryDirect(
  problem: IPoseProblem,
  start: IPoseState,
  limit: number,
  spared?: ReadonlyMap<number, readonly number[]>,
  share: number = limit,
  from: readonly IPoseMiss[] | null = start.misses,
): IDirectTry {
  if (spared === undefined && share === limit && limit > 1 &&
    (problem.freedoms.length === 2 ||
      start.ease.offsets.some((offset) => offset !== 0))) {
    const folded = foldPins(problem, start, Math.min(ROUNDS, limit) - 1);
    if (folded?.state) return { state: folded.state, rounds: folded.rounds };
    if (folded) {
      const left = Math.min(ROUNDS, limit) - folded.rounds;
      const full = solveDirect(
        problem,
        start,
        left,
        spared,
        share - folded.rounds,
        from,
      );
      return { ...full, rounds: folded.rounds + full.rounds };
    }
  }
  return solveDirect(problem, start, limit, spared, share, from);
}

function solveDirect(
  problem: IPoseProblem,
  start: IPoseState,
  limit: number,
  spared: ReadonlyMap<number, readonly number[]> | undefined,
  share: number,
  from: readonly IPoseMiss[] | null,
): IDirectTry {
  const { freedoms, bodies } = problem;
  const count: number = freedoms.length;
  const holds = ({ misses }: IPoseState): boolean => misses.every(
    ({ most }) => most <= MET,
  );
  const worstMiss = ({ misses }: IPoseState): number =>
    misses.reduce(
      (most: number, { most: one }): number => Math.max(most, one),
      0,
    );
  const stands: boolean = holds(start) &&
    start.ease.offsets.every((offset: number): boolean => offset === 0);
  if (stands && (worstMiss(start) <= SETTLED ||
    limit < 1))
    return { state: start, rounds: 0 };

  if (spared === undefined && share === limit && limit > 0) {
    const driven = keyedDrive(problem, start);
    if (driven) return { state: driven, rounds: 1 };
  }
  const series = prepareSeries(freedoms);
  /** Unknowns at a bound, with the side. */
  const pressed: Int8Array = new Int8Array(count);
  /** Bounded rows that count as equations, with the side. */
  const joined: Map<string, 1 | -1> = new Map();
  let now: IPoseState = start;
  let keys: readonly string[] = [];
  /** Name the rows of a pose and join those that it passes. */
  const join = (state: IPoseState): boolean => {
    keys = keyRows(state.rows);
    let anew: boolean = false;
    state.rows.flat().forEach((row: IPoseRow, index: number): void => {
      const error: number = rowError(row);
      if (
        row.lower === row.upper || Math.abs(error) <= PASSED || joined.has(keys[index]!)
      )
        return;
      joined.set(keys[index]!, error > 0 ? 1 : -1);
      anew = true;
    });
    return anew;
  };
  join(start);

  /** The pose that misses least by the order of the ranks. A weaker one may give way for a stronger one. */
  let best: IPoseState = start;
  let stalled: number = 0;
  let noProgress: number = 0;
  /** The least that any pose on the way has missed at most. */
  let nearest: number = worstMiss(start);

  /** Greatest change of an unknown on the last step, as a part of its width. */
  let way: number = Infinity;
  const widthOf = (step: Float64Array): number =>
    step.reduce(
      (most: number, change, unknown): number => (change === 0
        ? most
        : Math.max(most, Math.abs(change) / freedoms[unknown]!.width)),
      0,
    );

  /**
   * How many ranks count once some of them give way, and the first one of these. The stronger ones stay equations, and
   * the weaker ones wait. 0 while none gives way.
   */
  let yields: number = 0;
  let giving: number = 0;
  /** The greatest miss of the ranks that are still to be met whole and that the best pose meets within the tolerance. */
  const worstHeld = (state: IPoseState): number => worstOf(
    state,
    yields > 0 ? giving : heldRanks(best),
  );
  /**
   * Go on from the best pose, and let the weakest rank give way that it does not meet whole.
   *
   * @param by What a rank that is met whole may still miss.
   */
  const giveWay = (by: number): boolean => {
    if (spared !== undefined) return false;
    const held: number = yields > 0 ? yields : heldRanks(best);
    const weakest: number = best.misses.slice(0, yields > 0 ? giving : held).map((
      { most },
    ) => most > by).lastIndexOf(
      true,
    );
    if (weakest < 0) return false;
    [yields, giving, now] = [held, weakest, best];
    pressed.fill(0);
    joined.clear();
    join(best);
    return true;
  };

  /** The pose before the last round. */
  let before: IPoseState | null = null;
  /** Whether a round has not halved the strongest rank that is missed beside the held ones, as where these contradict it. */
  const keeps = (from: IPoseState | null, to: IPoseState): boolean => {
    const rank: number = heldRanks(best);
    return rank === best.misses.length ||
      (from !== null &&
      to.misses[rank]!.most > from.misses[rank]!.most / 2);
  };
  let linear: boolean | undefined;
  let keyed: boolean | undefined;
  /** The easiest pose on the way in which everything holds, though the steps had not settled there. */
  let met: IPoseState | null = null;
  const unsettled = (round: number): IDirectTry => ({
    state: null,
    rounds: round,
    ...(met === null ? {} : { met }),
  });
  const rounds: number = Math.min(ROUNDS, limit);
  for (let round: number = 1; round <= rounds; ++round) {
    const { ease, box } = now;
    const rankOf: readonly number[] = now.rows.flatMap((own, rank) =>
      own.map(() => rank),
    );
    const equations = now.rows.flat().flatMap(
      (row: IPoseRow, index: number) => {
        const side: 1 | -1 | undefined = joined.get(keys[index]!);
        if (
          (row.lower !== row.upper && side === undefined) || (yields > 0 && rankOf[index]! >= yields)
        )
          return [];
        return [
          {
            row,
            rank: rankOf[index]!,
            key: keys[index]!,
            side: row.lower === row.upper ? 0 : side!,
            target: side === 1 ? (row.directUpper ?? row.upper) : row.lower,
          },
        ];
      },
    );
    const free: Uint8Array = Uint8Array.from(
      pressed,
      (side: number): number => (side === 0 ? 1 : 0),
    );
    const fixed: Float64Array = Float64Array.from(
      pressed,
      (side: number, unknown: number): number => (side === 0
        ? -ease.offsets[unknown]!
        : side < 0
          ? box.least[unknown]!
          : box.most[unknown]!),
    );
    const load = (
      matrix: readonly Float64Array[],
      balance: ReturnType<typeof prepareBalance>,
    ): Float64Array =>
      balance.load(Float64Array.from(matrix, (row, index: number): number =>
        fixed.reduce(
          (left: number, change: number, unknown: number): number => left - row[unknown]! * change,
          equations[index]?.target ?? 0,
        ),
      ));
    const solve = (matrix: readonly Float64Array[]): IPull => {
      const balance = prepareBalance(matrix, ease.weights, free);
      const loads: Float64Array = load(matrix, balance);
      const step: Float64Array = balance.pull(loads).map(
        (change: number, unknown: number): number => change + fixed[unknown]!,
      );
      return { step, loads, matrix, balance };
    };
    /**
     * Take the step again with the curve of the loads beside the cost of the departure.
     *
     * Each row of the curve becomes an unknown of its own with weight 1, which has to be the change of that row. So
     * the matrix stays one of equations over single costs. Where rows give way, what each of them leaves is such an
     * unknown too, with a weight beside which the departure is small, and pulls as much as it misses.
     */
    const bend = (
      { loads, matrix }: Pick<typeof answer, "loads" | "matrix">,
    ): Pick<typeof answer, "step" | "loads"> | null => {
      const gives: readonly number[] = yields === 0
        ? []
        : equations.flatMap(({ rank }, index) => (rank >= giving
            ? [index]
            : []));
      const pullBeside = (
        curve: readonly Float64Array[],
      ): Pick<typeof answer, "step" | "loads"> => {
        const ones: Float64Array = new Float64Array(curve.length + gives.length).fill(
          1,
        );
        const widen = (row: Float64Array, own: number): Float64Array => {
          const wide: Float64Array = new Float64Array(count + ones.length);
          wide.set(row);
          if (own >= 0) wide[count + own] = -1;
          return wide;
        };
        const rows: readonly Float64Array[] = [
          ...matrix.map((row, index) => widen(row, gives.includes(index) ? curve.length + gives.indexOf(index) : -1)),
          ...curve.map(widen),
        ];
        const weights: Float64Array = ones.map(
          (one, index) => (index < curve.length ? one : GIVES),
        );
        const balance = prepareBalance(
          rows,
          Float64Array.of(...ease.weights, ...weights),
          Uint8Array.of(...free, ...ones),
        );
        const all: Float64Array = load(rows, balance);
        return {
          step: balance.pull(all).slice(0, count).map(
            (change: number, unknown: number): number => change + fixed[unknown]!,
          ),
          loads: all.slice(0, equations.length),
        };
      };
      // What the stronger rows bear beside those that give way is not known before a step without a curve.
      const plainly = gives.length > 0 && gives.length < equations.length
        ? pullBeside([])
        : null;
      const borne: Float64Array = plainly?.loads ?? loads;
      const curve: readonly Float64Array[] = curveRows(problem, now, equations.map((
        { row, target },
        index,
      ) =>
        [row, -(gives.includes(index) ? GIVES * target : borne[index]!)] as const));
      return curve.length > 0 || (gives.length > 0 && plainly === null)
        ? pullBeside(curve)
        : plainly;
    };
    /**
     * Bring a pose at the end of a small step to the middle of what it holds. The slopes have hardly changed on
     * that step, so its matrix serves again. The next solve that begins there would take this step otherwise.
     */
    const centre = (state: IPoseState): IPoseState => {
      if (worstMiss(state) <= SETTLED) return state;
      const rows: readonly IPoseRow[] = state.rows.flat();
      const places: ReadonlyMap<string, number> = new Map(
        keys.map((key, index) => [key, index]),
      );
      const left: Float64Array = Float64Array.from(
        equations,
        ({ key, side }): number => {
          const row: IPoseRow | undefined = rows[places.get(key) ?? -1];
          return row === undefined
            ? 0
            : side === 1
              ? (row.directUpper ?? row.upper)
              : row.lower;
        },
      );
      const shift: Float64Array = answer.balance.pull(
        answer.balance.load(left),
      );
      const { least, most } = state.box;
      if (
        shift.some((change, unknown) => change < least[unknown]! || change > most[unknown]!)
      )
        return state;
      const centred: IPoseState = readState(
        problem,
        movePose(problem, state.pose, shift),
        spared,
        true,
      );
      return holds(centred) && worstMiss(centred) < worstMiss(state)
        ? centred
        : state;
    };
    /**
     * Whether the equations that a pose meets decide all that it misses, so that no order of the ranks finds another
     * pose near it. Each missed row and the ones of its rank that hang together with it then repeat stronger ones. A
     * bound may still be left for what is missed, and a row without a slope shows no way at all.
     */
    const isFixed = (state: IPoseState): boolean => {
      if (pressed.some((side) => side !== 0)) return false;
      const own = state.rows.flatMap((some, rank) => some.map((row) => ({ row, rank })))
        .flatMap((one, index) => (one.row.lower === one.row.upper || joined.has(keys[index]!) ? [one] : []));
      const { repeats, groups } = prepareBalance(
        own.map(({ row }) => row.change),
        ease.weights,
        free,
      );
      const stronger: number = yields > 0 ? yields : unmetOf(state);
      const missed: Set<number> = new Set();
      for (const [index, { row, rank }] of own.entries()) {
        if (rank < stronger || Math.abs(rowError(row)) <= MET) continue;
        if (
          row.change.every((slope, unknown) => slope === 0 || free[unknown] === 0)
        )
          return false;
        missed.add(groups[index]!);
      }
      return own.every(({ row, rank }, index) =>
        !missed.has(groups[index]!) || (row.lower === row.upper && (rank < stronger || repeats[index] === 1)));
    };
    let answer: IPull = solve(equations.map(({ row }) => row.change));
    const { step: first } = answer;
    let changed: Float64Array[] | undefined;
    for (const [i, { row }] of equations.entries()) {
      if (row.along === null) continue;
      const next = row.along(first);
      if (next !== null) (changed ??= answer.matrix.slice())[i] = next;
    }
    if (changed !== undefined) answer = solve(changed);
    const { matrix } = answer;
    const plain: number = widthOf(answer.step);
    const even: boolean = plain > EVEN * way;
    const bent = yields > 0 || even ? bend(answer) : null;
    const { step, loads } = bent ?? answer;
    way = widthOf(step);

    const within: boolean = bent === null &&
      now.misses.every(({ most }) => most <= 1);
    const factor: number = series(within ? step : null);
    let anew: boolean = false;
    for (const [unknown, change] of step.entries()) {
      if (free[unknown] === 0) continue;
      const wanted: number = factor * change;
      const cut: number = Math.min(
        Math.max(wanted, box.least[unknown]!),
        box.most[unknown]!,
      );
      if (cut !== wanted) {
        pressed[unknown] = cut < wanted ? 1 : -1;
        anew = true;
      }
      step[unknown] = cut;
    }
    const far: boolean = step.some((
      change: number,
      unknown: number,
    ): boolean => {
      const { kind, body, step: trustStep } = freedoms[unknown]!;
      return Math.abs(change) > (
        kind === "shift"
          ? SHIFT_TO_STEP * trustStep
          : kind === "slide"
            ? SHIFT * bodies[body]!.reach
            : TURN
      );
    }) && !(keyed ??= hasLinearKeys(problem));
    const beyond: boolean = linesToward(box, step).some(
      ({ terms, room }) => terms.reduce((sum: number, [unknown, share]) => sum + share * step[unknown]!, 0) > room + SMALL,
    );
    if (stands && (beyond || far)) return { state: start, rounds: round };
    if (
      (beyond ||
      far) &&
      worstHeld(best) > MET &&
      keeps(before, now) &&
      giveWay(MET)
    )
      continue;
    if (beyond) return unsettled(round);
    if (far) {
      linear ??= hasLinearShifts(problem);
      const shifts = linear &&
        !step.some((change, index) => freedoms[index]!.kind !== "shift" && Math.abs(change) > TURN);
      if (!shifts && !translatesMass(problem, step)) return unsettled(round);
    }

    const next: IPoseState = readState(
      problem,
      movePose(problem, now.pose, step),
      spared,
      true,
    );
    if (stands)
      return { state: worstMiss(next) < worstMiss(start) ? next : start, rounds: round };
    if (round === 1 && isBeyondRoot(problem, next))
      return { state: null, rounds: round, contradicts: true };
    if (spared !== undefined && next.misses.every(({ most }) => isMet(most)))
      return { state: next, rounds: round };
    if (holds(next) && (met === null || next.ease.cost < met.ease.cost)) met = next;
    if (join(next)) anew = true;
    const small: boolean = step.every(
      (change: number, unknown: number): boolean => Math.abs(change) <= SMALL * freedoms[unknown]!.width,
    );
    // For affine slide equalities a second solve can only confirm the
    // same weighted projection. Require the next right hand side down
    // to its last bit, so the very same pull would cancel the offset.
    if (round === 1 && rounds > 1 && !small && !anew && within && !stands &&
      spared === undefined && share === limit && joined.size === 0 &&
      factor === 1 && sameProjection(problem, now, next, step)) return { state: next, rounds: round };
    if (small && !anew) {
      let wrong: boolean = false;
      pressed.forEach((side: number, unknown: number): void => {
        if (side === 0) return;
        /** What the rows want of an unknown at its bound. */
        const pull: number = matrix.reduce((
          sum: number,
          row: Float64Array,
          index: number,
        ): number =>
          sum + loads[index]! * row[unknown]!, 0) / ease.weights[unknown]!;
        if (side * (pull - ease.offsets[unknown]!) >= 0) return;
        pressed[unknown] = 0;
        wrong = true;
      });
      equations.forEach(({ key, side }, index: number): void => {
        // A value that is too great is held down by a load below 0.
        if (side === 0 || side * loads[index]! <= 0) return;
        joined.delete(key);
        wrong = true;
      });
      if (!wrong) {
        if (holds(next)) return { state: centre(next), rounds: round };
        if (yields > 0 && heldRanks(next) === next.misses.length)
          return { state: next, rounds: round };
        // Where one pose meets everything, no wish contradicts another.
        if (met !== null) return unsettled(round);
        const isBetter: boolean = from === null
          ? unmetOf(next) > 0
          : compareMisses(next.misses.map(lackOf), from.map(lackOf), 0) > 0;
        if (yields > 0 ? heldRanks(next) < yields : !isBetter)
          return { state: null, rounds: round };
        return {
          state: null,
          nearest: next,
          rounds: round,
          ...(isFixed(next) ? { fixed: true } : {}),
        };
      }
      series(null);
    }
    const gains: boolean = compareMisses(next.misses, best.misses, 0) > 0;
    if (gains) best = next;
    // Within the tolerance a way that ends comes nearer fast.
    const worst: number = worstMiss(next);
    const halves: boolean = worst < nearest / 2;
    const nears: boolean = holds(next) || (worst <= 1 && halves);
    nearest = Math.min(nearest, worst);
    if (round >= share && !halves) return unsettled(round);
    // Toward a chain that is a little too short the steps soon gain little, and then the poses swing from side to side.
    // So they do where the chain is so little too short that both of its sides count as met.
    const [left, last]: readonly [number, number] = [
      worstHeld(next),
      worstHeld(now),
    ];
    const whole: number = Math.max(left, last) > MET ? MET : SETTLED;
    if (
      even &&
      left > whole &&
      left > last / 2 &&
      keeps(now, next) &&
      giveWay(whole)
    )
      continue;
    if (gains || nears) {
      stalled = 0;
      noProgress = 0;
    } else {
      ++noProgress;
      if (!anew) ++stalled;
      if (stalled >= STALL_ROUNDS || noProgress >= CYCLE_ROUNDS)
        return unsettled(round);
    }
    [before, now] = [now, next];
  }
  return unsettled(Math.max(rounds, 0));
}

/** Whether the next solve would subtract its own exact answer without changing any rank. */
function sameProjection(
  problem: IPoseProblem,
  start: IPoseState,
  next: IPoseState,
  step: Float64Array,
): boolean {
  const { freedoms, props } = problem;
  if (props.reach || props.rates || props.solids || start.findings.length || next.findings.length ||
    start.box.lines.length || next.box.lines.length ||
    !freedoms.every(({ kind, comfort, cost }, i) =>
      kind === "slide" && comfort === null && cost > 0 && start.ease.offsets[i] === 0 &&
      next.ease.offsets[i] === step[i] && start.ease.weights[i] === next.ease.weights[i] &&
      next.box.least[i]! < 0 && next.box.most[i]! > 0)) return false;
  return start.rows.every((rows, rank) => {
    const after = next.rows[rank]!;
    return rows.length === after.length && rows.every((row, j) => {
      const one = after[j]!;
      if (row.ask?.type !== "measure" || row.ask.reader.type !== "coordinate" || one.ask !== row.ask ||
        row.lower !== row.upper || one.lower !== 0 || one.upper !== 0 ||
        row.along || one.along || !row.change.every((x, i) => x === one.change[i])) return false;
      const right = one.change.reduce((sum, x, i) => sum - x * -next.ease.offsets[i]!, one.lower);
      return Object.is(right, row.lower);
    });
  });
}

/** How many ranks a pose meets within their tolerance, before the first one that it does not. */
function heldRanks({ misses }: IPoseState): number {
  const rank: number = misses.findIndex(({ most }) => !isMet(most));
  return rank < 0 ? misses.length : rank;
}

/** The greatest miss of the first ranks of a pose. */
function worstOf({ misses }: IPoseState, count: number): number {
  return misses.slice(0, count).reduce(
    (most: number, one): number => Math.max(most, one.most),
    0,
  );
}

/** What a rank lacks, which is nothing where it is met. */
function lackOf(miss: IPoseMiss): IPoseMiss {
  return miss.most <= MET ? { most: 0, sum: 0 } : miss;
}

/** The first rank that a pose misses. */
function unmetOf({ misses }: IPoseState): number {
  const rank: number = misses.findIndex(({ most }) => most > MET);
  return rank < 0 ? misses.length : rank;
}

/**
 * Whether every wish is affine in the world shifts, so that a shift is as true far away as near.
 *
 * A site of a body whose joints stand still lies at `x + R r`. In axes independent of the unknowns
 * its coordinates and their projections are affine in the shift `x`, whatever the lever arm `r` is,
 * and its directions do not read `x`. Only the turn `R` is curved, and it keeps its own bound.
 * Check the original asks, since a slack contact can be absent from the rows of this pose.
 *
 * @reference [Ceres Solver](https://github.com/ceres-solver/ceres-solver/blob/master/internal/ceres/levenberg_marquardt_strategy.cc): the radius grows while the linear model foretells the real change, so nothing bounds an affine one.
 */
function hasLinearShifts(
  { props, ground, bodies, freedoms }: IPoseProblem,
): boolean {
  if (
    ground.asks.size === 0 || props.solids !== null || props.reach !== null || props.rates !== null ||
    freedoms.some(({ coordinate }) => coordinate >= 0)
  ) return false;
  const fixed = (frame: IAutoMovieResolvedFrame): boolean =>
    frame.type === "fixed"
      ? !bodies.some(({ body }) => body === frame.body)
      : frame.type === "derived" &&
        (frame.rule.type === "base" || frame.rule.type === "held" || frame.rule.type === "delayed");
  for (const [number, asks] of ground.asks) {
    // Masses, joints, bends and speeds have their own negative numbers.
    if (number < 0 || asks.length === 0) return false;
    for (const ask of asks) {
      if (ask.type === "hold") {
        if (ask.surfaces !== null || !fixed(ask.a) || ask.b.type !== "fixed")
          return false;
      } else if (ask.type !== "measure" || ask.reader.type !== "distance" ||
        ask.reader.along === null || !fixed(ask.reader.from) || ask.reader.to.type !== "fixed") return false;
    }
  }
  return true;
}

/**
 * When all turns stay fixed, the world position of each link is a sum
 * of translations along constant axes. Frame differences in those axes
 * and a mass-weighted mean are affine in exactly the same step. Keep
 * the usual range checks and read every row again at the resulting pose.
 */
function translatesMass(
  { props, freedoms, ground, masses, bodies }: IPoseProblem,
  step: Float64Array,
): boolean {
  // A support edge can become binding inside a long step even if the
  // initial pose has no active edge. Only extend centre equalities.
  if (masses.length === 0 || props.masses.some(({ centre, edges }) =>
    edges.length > 0 || centre.every((value) => value === null)) ||
    props.solids !== null || props.reach !== null ||
    props.rates !== null || bodies.some(({ rig }) => rig.couplings.length > 0) ||
    freedoms.some(({ kind }, index) => kind !== "shift" && kind !== "slide" && step[index] !== 0))
    return false;
  for (const [number, asks] of ground.asks) {
    if (number < 0) {
      if (!masses.includes(number)) return false;
      continue;
    }
    if (asks.length === 0 || !asks.every((ask) => ask.type === "hold" &&
      ask.surfaces === null && ask.a.type === "fixed" && ask.b.type === "fixed"))
      return false;
  }
  return true;
}

/**
 * A coordinate key and a sum of constant multiples keep their exact slope
 * over any number of turns. Apply the same box, line and rank checks as on
 * a short step, without approximating this travel as a rotation of a site.
 */
function hasLinearKeys({ props, bodies, freedoms, joints, bends, masses }: IPoseProblem): boolean {
  if (joints.length || bends.length || masses.length || props.solids !== null ||
    props.part.statements.length === 0 || !props.part.statements.every((number) =>
      props.staging.statements[number]!.statement.type === "keys")) return false;
  return freedoms.every(({ kind, body, coordinate }) => {
    if (kind !== "turn" && kind !== "slide") return false;
    const { motion, by } = bodies[body]!.rig.coordinates[coordinate]!;
    return by === null && (motion === "turn" || motion === "slide");
  }) && bodies.every(({ rig }) => rig.couplings.every((law) =>
    law.type === "sum" && !law.engaged && law.while === undefined &&
    // The gain of a single segment repeats with its argument. Without
    // repetition even two rows have corners where the ends clamp.
    !law.tables?.some((table) => table !== null && (!table.repeats || table.rows.length !== 4)) &&
    !law.times?.some((index) => index >= 0)));
}

/** Tolerances beyond which a bounded row counts as passed. */
const PASSED: number = 0.01;

/** Greatest number of rounds. A near target takes 3 to 7. */
const ROUNDS: number = 12;

/** Consecutive rounds that better no rank, without active-set changes, before handing off to the ranked solver. */
const STALL_ROUNDS: number = 3;

/** Consecutive rounds without miss reduction (even across active-set toggles) before handing off. */
const CYCLE_ROUNDS: number = 5;

/** Part of the step before from which a step tells that the error falls evenly and not by squares. */
const EVEN: number = 0.25;

/** Weight of a squared miss, in tolerances, beside that of a squared radian where the rows give way. */
const GIVES: number = 1e4;

/** Longest step for which one straight line is trusted: radians, and as a part of the reach. */
const TURN: number = 1;

const SHIFT: number = 0.7;

/** Ratio of direct-try shift cap (`0.7 * reach`) to trust-region step (`0.5 * reach`). */
const SHIFT_TO_STEP: number = SHIFT / 0.5;

/** A step with the rows that give it. */
interface IPull {
  readonly step: Float64Array;
  readonly loads: Float64Array;
  readonly matrix: readonly Float64Array[];
  readonly balance: ReturnType<typeof prepareBalance>;
}

/** What the first try found. */
interface IDirectTry {
  /** The answer, or `null` when the full solver has to look. */
  readonly state: IPoseState | null;

  /**
   * Without an answer, the pose on which the steps have settled, when it misses less than the search did at first
   * by the order of the ranks. A row that contradicts stronger ones is left out, so what such a pose still misses is
   * for the ranks to share out. A pose on the way there is none, as it only shows how far the steps came.
   */
  readonly nearest?: IPoseState;

  /** Without an answer, the easiest pose on the way that meets every wish. Only its departure is still to be eased. */
  readonly met?: IPoseState;

  /** Set where the stronger rows leave the nearest pose no freedom in what it misses, so the ranks have nothing to share out. */
  readonly fixed?: true;

  /** Set where the length of a limb proves that no pose serves all wishes. */
  readonly contradicts?: true;

  /** Rounds that it took. */
  readonly rounds: number;
}
