import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { IRateRow } from "./IRateRow";
import { answerSpeeds } from "./answerSpeeds";
import { driftPose } from "./driftPose";
import { keyRows } from "./keyRows";
import { prepareBalance } from "./prepareBalance";
import { prepareMixing } from "./prepareMixing";
import { rankRates } from "./rankRates";
import { ratePose } from "./ratePose";
import { rateRows } from "./rateRows";
import { readState } from "./readState";
import { speedRows } from "./speedRows";

/**
 * Find the rates that keep a finished pose true while everything outside the part moves on.
 *
 * The rows stay at what is asked of them, and of all such rates those are taken that keep the
 * pose the easiest. For that the slope of the cost has to go on being balanced by the rows,
 * and the rows themselves turn with the pose. How fast they turn is read just before and just
 * after the moment and depends on the rates in turn, along a straight line. So the rates are
 * solved as one block, from a few such readings, and what is left of the balance ends that and
 * not the size of a step. Where the program of the rates has no answer, those are taken that
 * nothing holds, and the problem tells why.
 *
 * @param rests Whether the pose meets all its rows and is at rest. Without that the loads of
 *   the rows have no size, and the rates are the nearest to those of `near`.
 * @param firm How firm the pose is. What is left of the balance counts `1 / firm` times in the
 *   rates.
 */
export function rateOfPose(
  problem: IPoseProblem,
  state: IPoseState,
  hold: IPoseHold,
  rests: boolean,
  firm: number | null,
): IRatedPose {
  const { props, bodies, freedoms, findings } = problem;
  const { bends } = state.ease;
  const moves: boolean = bodies.every(({ body }): boolean => {
    const { velocity, rates } = props.near.bodies.find((one) => one.body === body)!;
    return velocity !== null && rates !== null;
  });
  if (!moves) {
    const still = state.pose.bodies.map(
      (one): IAutoMovieResolvedPose.IBody => (bodies.some(
        ({ body }) => body === one.body,
      )
        ? { ...one, velocity: null, rates: null }
        : one),
    );
    return { pose: { bodies: still }, answers: [], settled: true };
  }

  const near: Float64Array = Float64Array.from(
    freedoms,
    ({ body, kind, axis, coordinate, scale }): number => {
      const { velocity, rates } = props.near.bodies.find((one) => one.body === bodies[body]!.body)!;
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
  const speeds = speedRows(problem, state.pose);

  // A curve that passes the end of a range with one rate only touches it, so it has the rate 0 there.
  // What the greatest speed leaves from a neighbour is no end of a range and does not count.
  const { rows, atLeast, atMost } = hold;
  const touched = (unknown: number, most: boolean): boolean => {
    const { body, coordinate } = freedoms[unknown]!;
    return (most ? atMost : atLeast)[unknown] === 1 && coordinate >= 0 && props.passing?.includes(bodies[body]!.body) === true
      && state.box.limits[most ? freedoms.length + unknown : unknown]?.field !== "speed";
  };
  const pressed: Int8Array = hold.pressed.map((
    side: number,
    unknown: number,
  ): number =>
    (side !== 0 ? side : touched(unknown, true) ? 1 : touched(unknown, false) ? -1 : 0));
  const kept = rows.filter(
    ({ presses, row }) => presses && row?.drift !== null,
  );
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
  ): boolean => side !== hold.pressed[unknown])
    || asked[0]!.slice(freedoms.length).some(({ least }) => least === 0);
  let plain: boolean = rests &&
    !touches &&
    speeds.length === 0 &&
    props.rates === null;
  const free: Uint8Array = Uint8Array.from(
    pressed,
    (side: number): number => (side === 0 ? 1 : 0),
  );
  const changes: readonly Float64Array[] = kept.map(({ change }) => change);
  const balance = plain ? prepareBalance(changes, bends, free) : null;
  const along = (change: Float64Array, rates: Float64Array): number => change.reduce(
    (sum: number, share: number, unknown: number): number => sum + share * rates[unknown]!,
    0,
  );
  const find = (centre: Float64Array): Float64Array | null => {
    if (plain) {
      const eased: Float64Array = centre.map(
        (rate: number, unknown: number): number => (free[unknown] === 1
          ? rate
          : 0),
      );
      const pull: Float64Array = balance!.pull(
        balance!.load(
          Float64Array.from(
            kept,
            ({ row, change }): number => (row === null ? 0 : row.rate - row.drift!) - along(change, eased),
          ),
        ),
      );
      const rates: Float64Array = eased.map(
        (rate: number, unknown: number): number => rate + pull[unknown]!,
      );
      const leaves: boolean = rates.some((
        rate: number,
        unknown: number,
      ): boolean => (atLeast[unknown] === 1 && rate < -STILL) || (atMost[unknown] === 1 && rate > STILL))
        || rows.some(({ presses, row, change, side }): boolean => !presses && row?.drift !== null && side * (along(change, rates) - (row === null ? 0 : row.rate - row.drift!)) > STILL);
      if (!leaves) return rates;
      // What only touches a bound would leave it, so the bounds have to be asked as such.
      plain = false;
    }
    const program = takeStaged(rankRates(asked, bends, centre), findings);
    return program === null
      ? null
      : program.step.map(
          (change: number, unknown: number): number => change + centre[unknown]!,
        );
  };

  const first: Float64Array | null = find(base);
  let rates: Float64Array = first ?? base;
  const loaded = kept.filter(({ row, load }) => row !== null && load !== 0);
  let settled: boolean = first !== null;
  if (rests && settled && loaded.length > 0) {
    const names: readonly string[] = keyRows(state.rows);
    const places: ReadonlyMap<string, number> = new Map(
      state.rows.flat().map(
        (row, index: number) => [names[index]!, loaded.find((one) => one.row === row)?.load ?? 0] as const,
      ),
    );
    const pullAt = (going: Float64Array, seconds: number): Float64Array => {
      const read: IPoseState = readState(
        problem,
        driftPose(ratePose(problem, state.pose, going), seconds),
      );
      const pull: Float64Array = new Float64Array(freedoms.length);
      const keys: readonly string[] = keyRows(read.rows);
      read.rows.flat().forEach(({ change }, index: number): void => {
        const load: number = places.get(keys[index]!) ?? 0;
        if (load !== 0) change.forEach((
          share: number,
          unknown: number,
        ): void => {
          pull[unknown] = pull[unknown]! + load * share;
        });
      });
      return pull;
    };
    const greatest = (all: Float64Array): number => all.reduce(
      (most: number, one: number): number => Math.max(most, Math.abs(one)),
      0,
    );
    const exact: number = EXACT * Math.min(1, Math.max(0, firm ?? 1));
    const mix = prepareMixing(bends);
    let tried: Float64Array = rates;
    settled = false;
    for (
      let round: number = BLOCKS *
      (freedoms.length +
      1);
      round > 0 && !settled;
      --round
    ) {
      const [before, after] = [pullAt(tried, -STEP), pullAt(tried, STEP)];
      const next: Float64Array | null = find(
        base.map(
          (rate: number, unknown: number): number => rate + (after[unknown]! - before[unknown]!) / (2 * STEP * bends[unknown]!),
        ),
      );
      if (next === null) break;
      // What was found keeps the rows and the bounds, and what is tried next may not.
      rates = next;
      settled =
        greatest(rates.map((rate: number, unknown: number): number => rate - tried[unknown]!)) <= Math.max(STILL, exact * greatest(rates));
      tried = mix(tried, rates);
    }
  }
  return {
    pose: ratePose(problem, state.pose, rates),
    answers: answerSpeeds(problem, asked, bends, rates),
    settled,
  };
}

/** Seconds before and after the moment at which the change of the rows is read. */
const STEP: number = 1e-4;

/**
 * How often the rates are asked, for each unknown and once more. Once solves them as long as
 * no bound comes in or goes out on the way, and each time that one does begins it anew.
 */
const BLOCKS: number = 3;

/** Greatest error of a rate, as a part of the greatest rate. */
const EXACT: number = 1e-3;

/** Rate below which nothing moves, radians or metres per second. */
const STILL: number = 1e-9;

/** The pose with its rates. */
interface IRatedPose {
  /** All bodies. Those with unknowns have rates when all of them had some before, else none. */
  readonly pose: IAutoMovieResolvedPose;

  /** One answer for each wanted speed, as long as there are rates. */
  readonly answers: readonly AutoMovieKinematicsPoseSolve.IAnswer[];

  /** Whether the pose stays the easiest with these rates, as far as it was that. */
  readonly settled: boolean;
}
