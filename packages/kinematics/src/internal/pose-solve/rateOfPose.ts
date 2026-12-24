import type { IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { IRateRow } from "./IRateRow";
import { answerSpeeds } from "./answerSpeeds";
import { driftPose } from "./driftPose";
import { keyRows } from "./keyRows";
import { prepareBalance } from "./prepareBalance";
import { prepareSeries } from "./prepareSeries";
import { rankRates } from "./rankRates";
import { ratePose } from "./ratePose";
import { rateRows } from "./rateRows";
import { readState } from "./readState";
import { speedRows } from "./speedRows";

/** Seconds before and after the moment at which the change of the rows is read. */
const STEP: number = 1e-4;

/** Greatest number of times that the rates are asked again. */
const ROUNDS: number = 8;

/** Part of the greatest rate below which a change of the rates is none. */
const SAME: number = 1e-3;

/** Rate below which nothing goes outward, radians or metres per second. */
const STILL: number = 1e-9;

/** The pose with its rates. */
interface IRatedPose {
  /** All bodies. Those with unknowns have rates when all of them had some before, else none. */
  readonly pose: IAutoMovieResolvedPose;

  /** One answer for each wanted speed, as long as there are rates. */
  readonly answers: readonly AutoMovieKinematicsPoseSolve.IAnswer[];
}

/**
 * Find the rates that keep a finished pose true while everything outside the part moves on.
 *
 * The rows stay at what is asked of them, and of all such rates those are taken that keep the
 * pose the easiest. For that the slope of the cost has to go on being balanced by the rows,
 * and the rows themselves turn with the pose. How fast they turn is read just before and just
 * after the moment, so the rates are asked a few times.
 *
 * @param rests Whether the pose meets all its rows and is at rest. Without that the loads of
 *   the rows have no size, and the rates are the nearest to those of `near`.
 */
export function rateOfPose(problem: IPoseProblem, state: IPoseState, hold: IPoseHold, rests: boolean): IAutoMovieStagingResult<IRatedPose> {
  const { props, bodies, freedoms } = problem;
  const { bends } = state.ease;
  const moves: boolean = bodies.every(({ body }): boolean => {
    const { velocity, rates } = props.near.bodies.find((one) => one.body === body)!;
    return velocity !== null && rates !== null;
  });
  if (!moves) {
    const still = state.pose.bodies.map((one): IAutoMovieResolvedPose.IBody => (bodies.some(({ body }) => body === one.body) ? { ...one, velocity: null, rates: null } : one));
    return { success: true, value: { pose: { bodies: still }, answers: [] } };
  }

  const near: Float64Array = Float64Array.from(freedoms, ({ body, kind, axis, coordinate, scale }): number => {
    const { velocity, rates } = props.near.bodies.find((one) => one.body === bodies[body]!.body)!;
    if (coordinate >= 0) return rates![coordinate]! / scale;
    const { x, y, z } = kind === "shift" ? velocity!.linear : velocity!.angular;
    return [x, y, z][axis]! / scale;
  });
  // What nobody has stated is drawn to its value of least cost and not to a movement of near.
  const base: Float64Array = near.map((rate: number, unknown: number): number => (freedoms[unknown]!.cost * rate) / bends[unknown]!);
  const speeds = speedRows(problem, state.pose);
  if (!speeds.success) return speeds;

  const { rows, pressed, atLeast, atMost } = hold;
  const kept = rows.filter(({ presses, row }) => presses && row?.drift !== null);
  const asked: readonly (readonly IRateRow[])[] = rateRows(problem, state, hold, speeds.value);
  let plain: boolean = rests && speeds.value.length === 0 && props.rates === null;
  const free: Uint8Array = Uint8Array.from(pressed, (side: number): number => (side === 0 ? 1 : 0));
  const changes: readonly Float64Array[] = kept.map(({ change }) => change);
  const balance = plain ? prepareBalance(changes, bends, free) : null;
  const along = (change: Float64Array, rates: Float64Array): number => change.reduce((sum: number, share: number, unknown: number): number => sum + share * rates[unknown]!, 0);
  const find = (centre: Float64Array): IAutoMovieStagingResult<Float64Array> => {
    if (plain) {
      const eased: Float64Array = centre.map((rate: number, unknown: number): number => (free[unknown] === 1 ? rate : 0));
      const pull: Float64Array = balance!.pull(balance!.load(Float64Array.from(kept, ({ row, change }): number => (row === null ? 0 : row.rate - row.drift!) - along(change, eased))));
      const rates: Float64Array = eased.map((rate: number, unknown: number): number => rate + pull[unknown]!);
      const leaves: boolean = rates.some((rate: number, unknown: number): boolean => (atLeast[unknown] === 1 && rate < -STILL) || (atMost[unknown] === 1 && rate > STILL))
        || rows.some(({ presses, row, change, side }): boolean => !presses && row?.drift !== null && side * (along(change, rates) - (row === null ? 0 : row.rate - row.drift!)) > STILL);
      if (!leaves) return { success: true, value: rates };
      // What only touches a bound would leave it, so the bounds have to be asked as such.
      plain = false;
    }
    const program = rankRates(asked, bends, centre);
    return program.success ? { success: true, value: program.value.step.map((change: number, unknown: number): number => change + centre[unknown]!) } : program;
  };

  const first: IAutoMovieStagingResult<Float64Array> = find(base);
  if (!first.success) return first;
  let rates: Float64Array = first.value;
  const loaded = kept.filter(({ row, load }) => row !== null && load !== 0);
  if (rests && speeds.value.length === 0 && loaded.length > 0) {
    const names: readonly string[] = keyRows(state.rows);
    const places: ReadonlyMap<string, number> = new Map(state.rows.flat().map((row, index: number) => [names[index]!, loaded.find((one) => one.row === row)?.load ?? 0] as const));
    const pullAt = (seconds: number): IAutoMovieStagingResult<Float64Array> => {
      const read: IAutoMovieStagingResult<IPoseState> = readState(problem, driftPose(ratePose(problem, state.pose, rates), seconds));
      if (!read.success) return read;
      const pull: Float64Array = new Float64Array(freedoms.length);
      const keys: readonly string[] = keyRows(read.value.rows);
      read.value.rows.flat().forEach(({ change }, index: number): void => {
        const load: number = places.get(keys[index]!) ?? 0;
        if (load !== 0) change.forEach((share: number, unknown: number): void => {
          pull[unknown] = pull[unknown]! + load * share;
        });
      });
      return { success: true, value: pull };
    };
    const series = prepareSeries(freedoms);
    for (let round: number = 0; round < ROUNDS; ++round) {
      const [before, after] = [pullAt(-STEP), pullAt(STEP)];
      if (!before.success) return before;
      if (!after.success) return after;
      const next = find(base.map((rate: number, unknown: number): number => rate + (after.value[unknown]! - before.value[unknown]!) / (2 * STEP * bends[unknown]!)));
      if (!next.success) return next;
      const step: Float64Array = next.value.map((rate: number, unknown: number): number => rate - rates[unknown]!);
      // Rates between two that keep the bounds keep them too, and rates beyond them may not.
      const factor: number = Math.min(series(step), plain ? Infinity : 1);
      rates = rates.map((rate: number, unknown: number): number => rate + factor * step[unknown]!);
      const greatest = (all: Float64Array): number => all.reduce((most: number, one: number): number => Math.max(most, Math.abs(one)), 0);
      if (greatest(step) <= SAME * greatest(rates)) break;
    }
  }
  const answers = answerSpeeds(problem, asked, bends, rates);
  return answers.success ? { success: true, value: { pose: ratePose(problem, state.pose, rates), answers: answers.value } } : answers;
}
