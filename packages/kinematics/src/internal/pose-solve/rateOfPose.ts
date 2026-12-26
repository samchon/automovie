import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { IRateRow } from "./IRateRow";
import { answerSpeeds } from "./answerSpeeds";
import { asksPlaceAlone } from "./asksPlaceAlone";
import { onlyArrives } from "./onlyArrives";
import { prepareBalance } from "./prepareBalance";
import { rankRates } from "./rankRates";
import { ratePose } from "./ratePose";
import { rateRows } from "./rateRows";
import { sharpnessOf } from "./sharpnessOf";
import { softenRows } from "./softenRows";
import { speedRows } from "./speedRows";
import { yieldRates } from "./yieldRates";

/**
 * Find the rates that keep a finished pose true while everything outside the part moves on.
 *
 * The rows stay at what is asked of them, and of all such rates those are taken that are the
 * nearest to those of `near` by the cost of each unknown. So a joint that no row holds goes on
 * with its base. This is one linear solve, and a second one only where the rates pass the bounds
 * that the caller has for them. Where the program of the rates has no answer, those
 * are taken that nothing holds, and the problem tells why.
 *
 * @param rests Whether the pose meets all its rows and is at rest. Without that the loads of
 *   the rows have no size, and which bounds press is asked with the rates.
 */
export function rateOfPose(
  problem: IPoseProblem,
  state: IPoseState,
  hold: IPoseHold,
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
  const { atLeast, atMost } = hold;
  const rows = hold.rows.filter(({ row }) => row === null || (row.drift !== null && !asksPlaceAlone(problem, row, speeds)));
  const inward: 1 | -1 = onlyArrives(props) ? -1 : 1;
  const touched = (unknown: number, most: boolean): boolean => {
    const { body, coordinate } = freedoms[unknown]!;
    return (most ? atMost : atLeast)[unknown] === 1 && coordinate >= 0 && props.passing?.includes(bodies[body]!.body) === true
      && state.box.limits[most ? freedoms.length + unknown : unknown]?.field !== "speed";
  };
  /** One without room keeps still whether or not something presses it, so no curve touches its end. */
  const isLocked = (unknown: number): boolean => atLeast[unknown] === 1 && atMost[unknown] === 1;
  const pressed: Int8Array = hold.pressed.map((
    side: number,
    unknown: number,
  ): number =>
    (side !== 0 ? side : touched(unknown, true) ? 1 : touched(unknown, false) || isLocked(unknown) ? -1 : 0));
  const kept = rows.filter(({ presses }) => presses);
  const asked: readonly (readonly IRateRow[])[] = rateRows(
    problem,
    state,
    { ...hold, pressed },
    speeds,
  );
  // Rows of the ranges and of the limits of several coordinates that a passing body only touches.
  const touches: boolean = pressed.some((
    side: number,
    unknown: number,
  ): boolean => side !== hold.pressed[unknown] && !isLocked(unknown))
    || asked[0]!.slice(freedoms.length).some(({ least }) => least === 0);
  const plain: boolean = rests && !touches && speeds.length === 0;
  const along = (change: Float64Array, rates: Float64Array): number => change.reduce(
    (sum: number, share: number, unknown: number): number => sum + share * rates[unknown]!,
    0,
  );
  const find = (
    centre: Float64Array,
    wanted: readonly (readonly IRateRow[])[],
    direct: boolean,
  ): readonly [rates: Float64Array, settled: boolean, yields: readonly number[]] => {
    if (direct) {
      const free: Uint8Array = Uint8Array.from(
        pressed,
        (side: number): number => (side === 0 ? 1 : 0),
      );
      const changes: readonly Float64Array[] = kept.map(({ change }) => change);
      const balance = prepareBalance(changes, bends, free);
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
      const leaves: boolean = rates.some((
        rate: number,
        unknown: number,
      ): boolean => (atLeast[unknown] === 1 && rate < -STILL) || (atMost[unknown] === 1 && rate > STILL))
        || rows.some(({ presses, row, change, side }): boolean => !presses && (row === null ? 1 : inward) * side * (along(change, rates) - (row === null ? 0 : row.rate - row.drift!)) > STILL);
      // Dependent rows can agree on position but ask for incompatible rates.
      // Share the conflict by rank unless the row has no free direction to move.
      if (!leaves && !changes.some((change, index): boolean =>
        balance.repeats[index] === 1 &&
        Math.abs(along(change, pull) - right[index]!) > STILL &&
        change.some((value, unknown): boolean => value !== 0 && free[unknown] === 1),
      )) {
        const softness: Float64Array | null = yieldRates(freedoms, [kept.map(({ row, change }) => ({
          change, sharpness: row === null ? 0 : sharpnessOf(bodies, row.unit, row.tolerance),
        }))], null, balance, bends, free);
        const gives: readonly boolean[] = kept.map(({ row, change }, index) =>
          row !== null && (softness?.[index] || isFlat(change, sharpnessOf(bodies, row.unit, row.tolerance), free)) !== false);
        const firm: number = gives.filter((one, index) => !one && balance.repeats[index] === 0).length;
        const yields: readonly number[] = firm >= countOf(free) ? [] : kept.flatMap(({ row }, index) => (gives[index] ? [row!.statement] : []));
        if (softness === null) return [rates, true, yields];
        const wide: readonly Float64Array[] = softenRows(changes, softness);
        const width: number = wide[0]!.length;
        const yielding = prepareBalance(
          wide,
          Float64Array.from({ length: width }, (_, place: number): number => bends[place] ?? 1),
          Uint8Array.from({ length: width }, (_, place: number): number => free[place] ?? 1),
        );
        const given: Float64Array = yielding.pull(yielding.load(right));
        return [eased.map((rate: number, unknown: number): number => rate + given[unknown]!), true, yields];
      }
    }
    // Which rows hold the rates is known only behind the program, so what gives way is asked there.
    let softness: Float64Array | null = null;
    for (;;) {
      const program = takeStaged(rankRates(wanted, bends, centre, softness), findings);
      if (program === null) return [centre, false, []];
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
        freedoms, holding, known === null ? null : Float64Array.from(places, (place) => known[place]!), null, bends, free,
      );
      if (found === null) {
        const every: readonly IRateRow[] = wanted.flat();
        const gives = (place: number): boolean => every[place]!.statement >= 0 &&
          (known !== null && known[place] !== 0 || isFlat(every[place]!.change, every[place]!.sharpness, free));
        return [
          centre.map((rate: number, unknown: number): number => rate + program.step[unknown]!), program.stopped === "settled",
          places.filter((place) => !gives(place)).length >= countOf(free)
            ? []
            : every.flatMap(({ statement }, place) => (gives(place) ? [statement] : [])),
        ];
      }
      const next: Float64Array = known?.slice() ?? new Float64Array(first);
      places.forEach((place: number, index: number): void => {
        next[place] = found[index]!;
      });
      softness = next;
    }
  };

  // The bounds of the caller are the last rank. Rates that stay within them unasked are the answer.
  const bounds: AutoMovieKinematicsPoseSolve.IRates | null = props.rates;
  let [rates, settled, yields] = find(base, bounds === null ? asked : asked.slice(0, -1), plain);
  if (bounds !== null && rates.some((rate: number, unknown: number): boolean => {
    const value: number = rate * freedoms[unknown]!.scale;
    return value < bounds.least[unknown]! || value > bounds.most[unknown]!;
  }))
    [rates, settled, yields] = find(base, asked, false);
  return {
    pose: ratePose(problem, state.pose, rates),
    answers: answerSpeeds(problem, asked, bends, rates),
    settled,
    yields: [...new Set(yields)].filter((statement) => statement >= 0),
  };
}

/** Whether the greatest slope of a row is no leverage by itself, at the same border as in `yieldRates`. */
function isFlat(change: Float64Array, sharpness: number, free: Uint8Array): boolean {
  return change.every((slope, unknown) => free[unknown] === 0 || slope * slope < sharpness);
}

/** How many unknowns nothing presses. */
function countOf(free: Uint8Array): number {
  return free.reduce((sum: number, one: number): number => sum + one, 0);
}

/** Rate below which nothing moves, radians or metres per second. */
const STILL: number = 1e-9;

/** The pose with its rates. */
interface IRatedPose {
  /** All bodies. Those with unknowns have rates when all of them had some before, else none. */
  readonly pose: IAutoMovieResolvedPose;

  /** One answer for each wanted speed, as long as there are rates. */
  readonly answers: readonly AutoMovieKinematicsPoseSolve.IAnswer[];

  /** Whether the rate solve finished every rank. */
  readonly settled: boolean;

  /**
   * Statements with a row that gave way because no slope of the pose moves its value. None where the other rows
   * leave no freedom that could take another rate for them.
   */
  readonly yields: readonly number[];
}
