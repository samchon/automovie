import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { takeStaged } from "../staged-answers/takeStaged";
import { AT_LIMIT } from "./AT_LIMIT";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { IRateRow } from "./IRateRow";
import { answerSpeeds } from "./answerSpeeds";
import { asksPlaceAlone } from "./asksPlaceAlone";
import { holdMissed } from "./holdMissed";
import { holdVelocity } from "./holdVelocity";
import { listYields } from "./listYields";
import { onlyArrives } from "./onlyArrives";
import { passesLine } from "./passesLine";
import { prepareBalance } from "./prepareBalance";
import { rankRates } from "./rankRates";
import { ratePose } from "./ratePose";
import { rateRows } from "./rateRows";
import { ratesInReach } from "./ratesInReach";
import { sharpnessOf } from "./sharpnessOf";
import { softenRows } from "./softenRows";
import { speedRows } from "./speedRows";
import { yieldRates } from "./yieldRates";

/**
 * Find the rates that keep a finished pose true while everything outside the part moves on.
 *
 * The rows stay at what is asked of them, and of all such rates those are taken that are the
 * nearest to those of `near` by the cost of each unknown. So a joint that no row holds goes on
 * with its base. The linear solve is repeated at a change of tangent or where the rates pass
 * the bounds that the caller has for them. Where the program of the rates has no answer, those
 * are taken that nothing holds, and the problem tells why.
 *
 * @param rests Whether the pose meets all its rows and is at rest. Without that the loads of
 *   the rows have no size, and which bounds press is asked with the rates.
 */
export function rateOfPose(
  problem: IPoseProblem,
  state: IPoseState,
  standing: IPoseHold,
  rests: boolean,
): IRatedPose {
  const { props, bodies, bodyIndex, freedoms, findings } = problem;
  const count: number = freedoms.length;
  const { bends } = state.ease;
  const nearByBody: Map<number, IAutoMovieResolvedPose.IBody> = new Map(
    props.near.bodies.map((one) => [one.body, one]),
  );
  const moves: boolean = bodies.every(({ body }): boolean => {
    const { velocity, rates } = nearByBody.get(body)!;
    return velocity !== null && rates !== null;
  });
  if (!moves) {
    const byBody: ReadonlyMap<number, IPoseProblem.IBody> =
      bodyIndex ?? new Map(bodies.map((one) => [one.body, one]));
    const still = state.pose.bodies.map(
      (one): IAutoMovieResolvedPose.IBody => (byBody.has(one.body)
        ? { ...one, velocity: null, rates: null }
        : one),
    );
    return { pose: { bodies: still }, answers: [], settled: true, yields: [] };
  }

  // A missed wish can press a stronger bound. Only its tangent needs
  // these loads. They never enter the position report.
  const hold: IPoseHold = rests ? standing : holdMissed(problem, state) ?? standing;
  const near: Float64Array = Float64Array.from(
    freedoms,
    ({ body, kind, axis, coordinate, scale }): number => {
      const { velocity, rates } = nearByBody.get(bodies[body]!.body)!;
      if (coordinate >= 0) return rates![coordinate]! / scale;
      const { x, y, z } = kind === "shift"
        ? velocity!.linear
        : velocity!.angular;
      return [x, y, z][axis]! / scale;
    },
  );
  // What nobody has stated is drawn to its value of least cost and not to a movement of near.
  const base: Float64Array = near.map(
    (rate: number, unknown: number): number => (freedoms[unknown]!.cost * rate) / bends[unknown]!,
  );
  const speeds = speedRows(problem, state);

  // A curve that passes the end of a range with one rate only touches it, so it has the rate 0 there.
  // What the greatest speed leaves from a neighbour is no end of a range and does not count.
  // Two neighbours can force a unique value at a passing knot even at full speed.
  // These bounds carry position loads but put no stop on its instantaneous rate.
  const travel = props.reach?.jointsOnly || props.reach?.other !== undefined;
  const isTravel = (index: number): boolean => {
    const field = state.box.limits[index]?.field;
    return field === "speed" || field === "acceleration";
  };
  const atLeast = travel
    ? hold.atLeast.map((flag, i) =>
        isTravel(i) ? 0 : flag,
      )
    : hold.atLeast;
  const atMost = travel
    ? hold.atMost.map((flag, i) =>
        isTravel(count + i) ? 0 : flag,
      )
    : hold.atMost;
  const rows = hold.rows.filter(
    ({ row }) => row === null || (row.drift !== null && !asksPlaceAlone(problem, row, speeds)),
  );
  const inward: 1 | -1 = onlyArrives(props) ? -1 : 1;
  const touched = (unknown: number, most: boolean): boolean => {
    const { body, coordinate } = freedoms[unknown]!;
    return (most ? atMost : atLeast)[unknown] === 1 && coordinate >= 0 && props.passing?.includes(bodies[body]!.body) === true
      && !isTravel(most ? freedoms.length + unknown : unknown);
  };
  /** One without room keeps still whether or not something presses it, so no curve touches its end. */
  const isLocked = (unknown: number): boolean => atLeast[unknown] === 1 &&
    atMost[unknown] === 1;
  const pressed: Int8Array = hold.pressed.map((
    side: number,
    unknown: number,
  ): number =>
    ((side < 0 && atLeast[unknown]) || (side > 0 && atMost[unknown]) ? side
      : touched(unknown, true) ? 1 : touched(unknown, false) || isLocked(unknown) ? -1 : 0));
  const kept = rows.filter(({ presses }) => presses);
  // The settled positions determine which tangents can still reach the neighbouring knots.
  const bounds: AutoMovieKinematicsPoseSolve.IRates | null = ratesInReach(problem, state);
  // The direct projection needs no identity rows, even with caller bounds that it meets.
  let asked: readonly (readonly IRateRow[])[] | undefined;
  const requests = (): readonly (readonly IRateRow[])[] =>
    (asked ??=
      rateRows(problem, state, { ...hold, pressed, atLeast, atMost }, speeds, base, bounds));
  // Rows of the ranges and of the limits of several coordinates that a passing body only touches.
  const touches: boolean = pressed.some((
    side: number,
    unknown: number,
  ): boolean => side !== hold.pressed[unknown] && !isLocked(unknown))
    || state.box.lines.some((line) => line.room <= AT_LIMIT && passesLine(problem, line));
  const corners = state.rows.some((rank) =>
    rank.some((row) => row.corner !== undefined),
  );
  const plain: boolean = rests && !touches && speeds.length === 0 && !corners;
  const along = (change: Float64Array, rates: Float64Array): number => change.reduce(
    (sum: number, share: number, unknown: number): number => sum + share * rates[unknown]!,
    0,
  );
  const find = (
    centre: Float64Array,
    withBounds: boolean,
    direct: boolean,
  ): readonly [rates: Float64Array, settled: boolean, yields: readonly number[]] => {
    if (direct) {
      const free: Uint8Array = Uint8Array.from(
        pressed,
        (side: number): number => (side === 0 ? 1 : 0),
      );
      const changes: readonly Float64Array[] = kept.map(({ change }) => change);
      const balance = prepareBalance(changes, bends, free, undefined, problem.work);
      const eased: Float64Array = centre.map(
        (rate: number, unknown: number): number => (free[unknown] === 1
          ? rate
          : 0),
      );
      const right: Float64Array = Float64Array.from(
        kept,
        ({ row, change }): number => (row === null ? 0 : row.rate - row.drift!) - along(change, eased),
      );
      const pull: Float64Array = balance.pull(balance.load(right));
      const rates: Float64Array = eased.map(
        (rate: number, unknown: number): number => rate + pull[unknown]!,
      );
      const leaves = (candidate: Float64Array): boolean => candidate.some((
        rate: number,
        unknown: number,
      ): boolean => (atLeast[unknown] === 1 && inward * rate < -STILL) || (atMost[unknown] === 1 && inward * rate > STILL))
        || rows.some(({ presses, row, change, side }): boolean =>
          !presses && inward * side * (along(change, candidate) - (row === null ? 0 : row.rate - row.drift!)) > STILL);
      // Dependent rows can agree on position but ask for incompatible rates.
      // Share the conflict by rank unless the row has no free direction to move.
      if (!leaves(rates) && !changes.some((change, index): boolean =>
        balance.repeats[index] === 1 &&
        Math.abs(along(change, pull) - right[index]!) > STILL &&
        change.some((value, unknown): boolean => value !== 0 && free[unknown] === 1),
      )) {
        const softness: Float64Array | null = yieldRates(
          freedoms,
          [
            kept.map(({ row, change }) => ({
              change,
              sharpness: row === null
                ? 0
                : sharpnessOf(bodies, row.unit, row.tolerance),
            })),
          ],
          null,
          balance,
          bends,
          free,
          problem.work,
        );
        const gives: readonly boolean[] = kept.map(({ row, change }, index) =>
          row !== null && ((softness !== null && softness[index] !== 0) ||
            isFlat(change, sharpnessOf(bodies, row.unit, row.tolerance), free)));
        const yields: readonly number[] = !gives.includes(true)
          ? []
          : listYields(
              kept.map(({ row, change }, index) => ({
                change,
                gives: gives[index]!,
                statement: row?.statement ?? -1,
                rank: row === null
                  ? -1
                  : state.rows.findIndex((own) => own.includes(row)),
              })),
              bends,
              free,
              problem.work,
            );
        if (softness === null) return [rates, true, yields];
        // The direct balance treats every row as a peer. A weak lower
        // priority must not make a stronger contact give way with it.
        const firstRank = kept[0]?.row;
        if (firstRank && state.rows.some((rank) =>
          rank.includes(firstRank) && kept.every(({ row }) => row !== null && rank.includes(row)))) {
          const wide: readonly Float64Array[] = softenRows(changes, softness);
          const width: number = wide[0]!.length;
          const yielding = prepareBalance(
            wide,
            Float64Array.from(
              { length: width },
              (_, place: number): number => bends[place] ?? 1,
            ),
            Uint8Array.from(
              { length: width },
              (_, place: number): number => free[place] ?? 1,
            ),
            undefined,
            problem.work,
          );
          const given: Float64Array = yielding.pull(yielding.load(right));
          const bent = eased.map(
            (rate: number, unknown: number): number => rate + given[unknown]!,
          );
          if (!leaves(bent)) return [bent, true, yields];
        }
      }
    }
    // Which rows hold the rates is known only behind the program, so what gives way is asked there.
    let wanted = withBounds || bounds === null
      ? requests()
      : requests().slice(0, -1);
    let softness: Float64Array | null = null;
    let turns = 0;
    for (;;) {
      const program = takeStaged(
        rankRates(wanted, bends, centre, softness, problem.work),
        findings,
      );
      if (program === null) return [centre, false, []];
      if (corners) {
        const rates = centre.map((rate, i) => rate + program.step[i]!);
        let changed = false;
        const next = wanted.map((rank) => rank.map((row) => {
          if (!row.turn) return row;
          const other = row.turn(rates);
          // At zero velocity either tangent gives the same derivative.
          // Keep the one already chosen to avoid cycling at a stop.
          if (other.least === row.least && other.most === row.most &&
            Math.abs(along(other.change, rates) - along(row.change, rates)) <= STILL) return row;
          changed = true;
          return other;
        }));
        if (changed) {
          // Each leader in a chain can switch the next follower. A
          // cycle that has no consistent tangent is not a settled rate.
          if (++turns > count + 1) return [rates, false, []];
          wanted = next;
          asked =
            withBounds || bounds === null ? next : [...next, requests().at(-1)!];
          softness = null;
          continue;
        }
      }
      const { active } = program;
      const free: Uint8Array = new Uint8Array(count).fill(1);
      for (const row of active[0]!) if (row < count) free[row] = 0;
      const places: number[] = [];
      let first: number = 0;
      const holding = wanted.map((rows, rank): readonly IRateRow[] => {
        // Of rows that say the same, the one that says it with the most leverage counts.
        const lengths: readonly number[] = rows.map(({ change }): number =>
          change.reduce((sum: number, share: number, unknown: number): number => sum + (free[unknown]! * share * share) / bends[unknown]!, 0));
        const own: readonly number[] = [...active[rank]!]
          .filter((row) => rank > 0 || row >= count)
          .sort((a, b) => lengths[b]! - lengths[a]!);
        places.push(...own.map((row) => first + row));
        first += rows.length;
        return own.map((row) => rows[row]!);
      });
      const known: Float64Array | null = softness;
      const found: Float64Array | null = yieldRates(
        freedoms,
        holding,
        known === null
          ? null
          : Float64Array.from(places, (place) => known[place]!),
        null,
        bends,
        free,
        problem.work,
      );
      if (found === null) {
        const every = wanted.flatMap((rows, rank) =>
          rows.map(({ change, sharpness, statement }) => ({
            change,
            sharpness,
            statement,
            rank,
          })),
        );
        const all = every.map((one, place) => ({
          ...one,
          gives: one.statement >= 0 && ((known !== null && known[place] !== 0) || isFlat(one.change, one.sharpness, free)),
        }));
        return [
          centre.map(
            (rate: number, unknown: number): number => rate + program.step[unknown]!,
          ),
          program.stopped === "settled",
          listYields(
            all.filter(({ gives }, place) => gives || places.includes(place)),
            bends,
            free,
            problem.work,
          ),
        ];
      }
      const next: Float64Array = known?.slice() ?? new Float64Array(first);
      places.forEach((place: number, index: number): void => {
        next[place] = found[index]!;
      });
      softness = next;
    }
  };

  // Rates that already meet the last rank need no second solve.
  let [rates, settled, yields] = find(base, false, plain);
  const excess: number = excessOf(rates);
  if (excess > 0) {
    const bound = find(base, true, false);
    const rest: number = excessOf(bound[0]);
    // Where the ranks above hold a rate outside of its bounds, the program gains only the
    // room of its own arithmetic. That is no reason to leave what they ask.
    if (!settled || rest === 0 || excess - rest > STILL)
      [rates, settled, yields] = bound;
  }
  if (settled && speeds.length === 0 && bounds === null && !props.reach)
    rates = holdVelocity(problem, state, rates, STILL, requests);
  // Use the rows of the solve that ran. Materialising the ranked program just to
  // describe an unconstrained column would add one dense identity per direct solve.
  const freeRates: number[] = [];
  const ties: (readonly [number, number])[][] = [];
  if (settled && yields.length === 0) {
    const held = new Uint8Array(count);
    // The Hermite intervals assume fixed neighbouring tangents. A joint
    // fit can change those together and checks the resulting curves again.
    // Only caller bounds and active stops survive that change of neighbours.
    const open = (i: number): boolean =>
      freedoms[i]!.coordinate >= 0 && !atLeast[i] && !atMost[i] &&
      (!props.rates ||
        (props.rates.least[i] === -Infinity &&
        props.rates.most[i] === Infinity));
    const mark = (change: Float64Array): void => {
      const terms: (readonly [number, number])[] = [];
      for (let i = 0; i < count; ++i) {
        if (change[i] === 0) continue;
        held[i] = 1;
        if (open(i)) terms.push([i, change[i]! / freedoms[i]!.scale]);
      }
      // A singleton pins its joint even if another row lets it move in a pair.
      if (terms.length) ties.push(terms);
    };
    if (asked === undefined) {
      for (const row of rows) mark(row.change);
    } else {
      // Both diagonal blocks are already known from flags and caller bounds.
      const ranks = asked.length - (bounds ? 1 : 0);
      for (let i = 0; i < ranks; ++i) {
        const rank = asked[i]!;
        for (let j = i === 0 ? count : 0; j < rank.length; ++j) {
          const row = rank[j]!;
          mark(row.change);
          // Easing cannot cross into the other branch of a rate law.
          for (const k of row.pinned ?? []) {
            held[k] = 1;
            if (open(k)) ties.push([[k, 1]]);
          }
        }
      }
    }
    for (let i = 0; i < count; ++i) if (!held[i] && open(i)) freeRates.push(i);
  }
  return {
    ...(freeRates.length ? { freeRates: Int32Array.from(freeRates) } : {}),
    ...(ties.some((row) => row.length > 1) ? { rateTies: ties } : {}),
    pose: ratePose(problem, state.pose, rates),
    answers: speeds.length === 0
      ? []
      : answerSpeeds(problem, requests(), bends, rates),
    settled,
    yields: [...new Set(yields)].filter((statement) => statement >= 0),
  };

  /** How far some rates lie outside of their bounds together, radians or metres per second. */
  function excessOf(some: Float64Array): number {
    return bounds === null ? 0 : some.reduce((sum: number, rate: number, unknown: number): number => {
      const { scale } = freedoms[unknown]!;
      const value: number = rate * scale;
      return sum + Math.max(0, bounds.least[unknown]! - value, value - bounds.most[unknown]!) / scale;
    }, 0);
  }
}

/** Whether the greatest slope of a row is no leverage by itself, at the same border as in `yieldRates`. */
function isFlat(
  change: Float64Array,
  sharpness: number,
  free: Uint8Array,
): boolean {
  return change.every(
    (slope, unknown) => free[unknown] === 0 || slope * slope < sharpness,
  );
}

/** Rate below which nothing moves, radians or metres per second. */
const STILL: number = 1e-9;

/** The pose with its rates. */
interface IRatedPose {
  readonly rateTies?: AutoMovieKinematicsPoseSolve.ISolved["rateTies"];
  /** Independent joint rates, indexed as the unknowns. */
  readonly freeRates?: Int32Array;

  /** All bodies. Those with unknowns have rates when all of them had some before, else none. */
  readonly pose: IAutoMovieResolvedPose;

  /** One answer for each wanted speed, as long as there are rates. */
  readonly answers: readonly AutoMovieKinematicsPoseSolve.IAnswer[];

  /** Whether the rate solve finished every rank. */
  readonly settled: boolean;

  /**
   * Statements with a row that gave way because no slope of the pose moves its value. None where rows that are not
   * weaker leave no freedom that could take another rate for them.
   */
  readonly yields: readonly number[];
}
