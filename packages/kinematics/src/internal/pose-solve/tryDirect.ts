import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { SETTLED } from "./SETTLED";
import { SMALL } from "./SMALL";
import { compareMisses } from "./compareMisses";
import { curveRows } from "./curveRows";
import { isBeyondRoot } from "./isBeyondRoot";
import { isMet } from "./isMet";
import { keyRows } from "./keyRows";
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
 * short. Then the rows give way, and what they miss counts with its curve. So the steps end at the pose that misses
 * least, for a chain at its full length.
 *
 * With `spared` the pose is only a part of the way to another one, which counts its departure from the same begin. So
 * the part ends with the first pose that meets its wishes, and what is still to ease there is eased on the way.
 *
 * @param limit Greatest number of rounds.
 * @param share Rounds after which each further one has to halve the greatest miss. Absent, all of them.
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
): IDirectTry {
  const { freedoms, bodies } = problem;
  const count: number = freedoms.length;
  const holds = ({ misses }: IPoseState): boolean => misses.every(
    ({ most }) => most <= MET,
  );
  const worstMiss = ({ misses }: IPoseState): number =>
    misses.reduce((most: number, { most: one }): number => Math.max(most, one), 0);
  const stands: boolean = holds(start) &&
    start.ease.offsets.every((offset: number): boolean => offset === 0);
  if (stands && (worstMiss(start) <= SETTLED || limit < 1)) return { state: start, rounds: 0 };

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
    step.reduce((most: number, change, unknown): number => (change === 0 ? most : Math.max(most, Math.abs(change) / freedoms[unknown]!.width)), 0);

  /** Whether the rows give way, so that the pose is wanted that misses them least. */
  let yields: boolean = false;
  /** Go on from the best pose with rows that give way, when it meets all within the tolerance. */
  const giveWay = (): boolean => {
    if (yields || spared !== undefined || !best.misses.every(({ most }) => isMet(most))) return false;
    yields = true;
    now = best;
    pressed.fill(0);
    joined.clear();
    join(best);
    return true;
  };

  let linear: boolean | undefined;
  const last: number = Math.min(ROUNDS, limit);
  for (let round: number = 1; round <= last; ++round) {
    const { ease, box } = now;
    const equations = now.rows.flat().flatMap(
      (row: IPoseRow, index: number) => {
        const side: 1 | -1 | undefined = joined.get(keys[index]!);
        if (row.lower !== row.upper && side === undefined) return [];
        return [
          {
            row,
            key: keys[index]!,
            side: row.lower === row.upper ? 0 : side!,
            target: side === 1 ? row.directUpper ?? row.upper : row.lower,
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
    const load = (matrix: readonly Float64Array[], balance: ReturnType<typeof prepareBalance>): Float64Array =>
      balance.load(Float64Array.from(matrix, (row, index: number): number =>
        fixed.reduce(
          (left: number, change: number, unknown: number): number => left - row[unknown]! * change,
          equations[index]?.target ?? 0,
        ),
      ));
    const solve = (
      sense: Float64Array | null,
    ) => {
      const matrix: readonly Float64Array[] = equations.map(
        ({ row }): Float64Array => (sense === null ? null : row.along?.(sense)) ?? row.change,
      );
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
     * the matrix stays one of equations over single costs. Where the rows give way, what each of them leaves is such an
     * unknown too, with a weight beside which the departure is small, and pulls as much as it misses.
     */
    const bend = ({ loads, matrix }: Pick<typeof answer, "loads" | "matrix">): Pick<typeof answer, "step" | "loads"> | null => {
      const curve: readonly Float64Array[] = curveRows(problem, now, equations.map(({ row, target }, index) =>
        [row, -(yields ? GIVES * target : loads[index]!)] as const));
      if (curve.length === 0 && !yields) return null;
      const ones: Float64Array = new Float64Array(curve.length + (yields ? matrix.length : 0)).fill(1);
      const widen = (row: Float64Array, own: number): Float64Array => {
        const wide: Float64Array = new Float64Array(count + ones.length);
        wide.set(row);
        if (own < ones.length) wide[count + own] = -1;
        return wide;
      };
      const rows: readonly Float64Array[] = [
        ...matrix.map((row, index) => widen(row, curve.length + index)), ...curve.map(widen),
      ];
      const weights: Float64Array = ones.map((one, index) => (index < curve.length ? one : GIVES));
      const balance = prepareBalance(rows, Float64Array.of(...ease.weights, ...weights), Uint8Array.of(...free, ...ones));
      const all: Float64Array = load(rows, balance);
      return {
        step: balance.pull(all).slice(0, count).map((change: number, unknown: number): number => change + fixed[unknown]!),
        loads: all.slice(0, equations.length),
      };
    };
    /**
     * Bring a pose at the end of a small step to the middle of what it holds. The slopes have hardly changed on
     * that step, so its matrix serves again. The next solve that begins there would take this step otherwise.
     */
    const centre = (state: IPoseState): IPoseState => {
      if (worstMiss(state) <= SETTLED) return state;
      const rows: readonly IPoseRow[] = state.rows.flat();
      const places: ReadonlyMap<string, number> = new Map(keys.map((key, index) => [key, index]));
      const left: Float64Array = Float64Array.from(equations, ({ key, side }): number => {
        const row: IPoseRow | undefined = rows[places.get(key) ?? -1];
        return row === undefined ? 0 : side === 1 ? row.directUpper ?? row.upper : row.lower;
      });
      const shift: Float64Array = answer.balance.pull(answer.balance.load(left));
      const { least, most } = state.box;
      if (shift.some((change, unknown) => change < least[unknown]! || change > most[unknown]!)) return state;
      const centred: IPoseState = readState(problem, movePose(problem, state.pose, shift), spared, true);
      return holds(centred) && worstMiss(centred) < worstMiss(state) ? centred : state;
    };
    let answer = solve(null);
    const { step: first } = answer;
    if (
      equations.some(({ row: { along } }) => along !== null && along(first) !== null)
    )
      answer = solve(first);
    const { matrix } = answer;
    const plain: number = widthOf(answer.step);
    const even: boolean = plain > EVEN * way;
    const bent = yields || even ? bend(answer) : null;
    const { step, loads } = bent ?? answer;
    way = widthOf(step);

    const within: boolean = bent === null && now.misses.every(({ most }) => most <= 1);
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
    });
    const beyond: boolean = linesToward(box, step).some(
      ({ terms, room }) => terms.reduce((sum: number, [unknown, share]) => sum + share * step[unknown]!, 0) > room + SMALL,
    );
    if (stands && (beyond || far)) return { state: start, rounds: round };
    if ((beyond || far) && giveWay()) continue;
    if (beyond) return { state: null, rounds: round };
    if (far) {
      linear ??= hasLinearShifts(problem);
      if (!linear || step.some((change, index) => freedoms[index]!.kind !== "shift" && Math.abs(change) > TURN))
        return { state: null, rounds: round };
    }

    const next: IPoseState = readState(
      problem,
      movePose(problem, now.pose, step),
      spared,
      true,
    );
    if (stands) return { state: worstMiss(next) < worstMiss(start) ? next : start, rounds: round };
    if (round === 1 && isBeyondRoot(problem, next)) return { state: null, rounds: round, contradicts: true };
    if (spared !== undefined && next.misses.every(({ most }) => isMet(most))) return { state: next, rounds: round };
    if (join(next)) anew = true;
    const small: boolean = step.every(
      (change: number, unknown: number): boolean => Math.abs(change) <= SMALL * freedoms[unknown]!.width,
    );
    if (small && !anew) {
      let wrong: boolean = false;
      pressed.forEach((side: number, unknown: number): void => {
        if (side === 0) return;
        /** What the rows want of an unknown at its bound. */
        const pull: number = matrix.reduce((sum: number, row: Float64Array, index: number): number =>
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
        if (yields && next.misses.every(({ most }) => isMet(most))) return { state: next, rounds: round };
        return unmetOf(next) > unmetOf(start) ? { state: null, nearest: next, rounds: round } : { state: null, rounds: round };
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
    if (round >= share && !halves) return { state: null, rounds: round };
    if (gains || nears) {
      stalled = 0;
      noProgress = 0;
    } else if (even && worst > worstMiss(now) / 2 && giveWay()) {
      // About a chain that is a little too short the poses swing from side to side and miss as much after each step.
      continue;
    } else {
      ++noProgress;
      if (!anew) ++stalled;
      if (stalled >= STALL_ROUNDS || noProgress >= CYCLE_ROUNDS)
        return { state: null, rounds: round };
    }
    now = next;
  }
  return { state: null, rounds: Math.max(last, 0) };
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
function hasLinearShifts({ props, ground, bodies, freedoms }: IPoseProblem): boolean {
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
        if (ask.surfaces !== null || !fixed(ask.a) || ask.b.type !== "fixed") return false;
      } else if (ask.type !== "measure" || ask.reader.type !== "distance" ||
        ask.reader.along === null || !fixed(ask.reader.from) || ask.reader.to.type !== "fixed") return false;
    }
  }
  return true;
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

/** What the first try found. */
interface IDirectTry {
  /** The answer, or `null` when the full solver has to look. */
  readonly state: IPoseState | null;

  /**
   * Without an answer, the pose on which the steps have settled, when it meets the strongest wish that the
   * start misses. A row that contradicts stronger ones is left out, so what such a pose still misses is
   * for the ranks to share out. A pose on the way there is none, as it only shows how far the steps came.
   */
  readonly nearest?: IPoseState;

  /** Set where the length of a limb proves that no pose serves all wishes. */
  readonly contradicts?: true;

  /** Rounds that it took. */
  readonly rounds: number;
}
