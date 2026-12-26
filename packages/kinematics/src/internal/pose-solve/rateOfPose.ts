import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { IRateRow } from "./IRateRow";
import { answerSpeeds } from "./answerSpeeds";
import { prepareBalance } from "./prepareBalance";
import { rankRates } from "./rankRates";
import { ratePose } from "./ratePose";
import { rateRows } from "./rateRows";
import { speedRows } from "./speedRows";
import { yieldRates } from "./yieldRates";

/**
 * Find the rates that keep a finished pose true while everything outside the part moves on.
 *
 * The rows stay at what is asked of them, and of all such rates those are taken that are the
 * nearest to those of `near` by the cost of each unknown. So a joint that no row holds goes on
 * with its base. This is one linear solve. Where the program of the rates has no answer, those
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
    return { pose: { bodies: still }, answers: [], settled: true };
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
  const speeds = speedRows(problem, state.pose);

  // A curve that passes the end of a range with one rate only touches it, so it has the rate 0 there.
  // What the greatest speed leaves from a neighbour is no end of a range and does not count.
  const { rows, atLeast, atMost } = hold;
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
  ): boolean => side !== hold.pressed[unknown] && !isLocked(unknown))
    || asked[0]!.slice(freedoms.length).some(({ least }) => least === 0);
  const plain: boolean = rests &&
    !touches &&
    speeds.length === 0 &&
    props.rates === null;
  const along = (change: Float64Array, rates: Float64Array): number => change.reduce(
    (sum: number, share: number, unknown: number): number => sum + share * rates[unknown]!,
    0,
  );
  const find = (centre: Float64Array): readonly [Float64Array, boolean] => {
    if (plain) {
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
        || rows.some(({ presses, row, change, side }): boolean => !presses && row?.drift !== null && side * (along(change, rates) - (row === null ? 0 : row.rate - row.drift!)) > STILL);
      // Dependent rows can agree on position but ask for incompatible rates.
      // Share the conflict by rank unless the row has no free direction to move.
      if (!leaves && !changes.some((change, index): boolean =>
        balance.repeats[index] === 1 &&
        Math.abs(along(change, pull) - right[index]!) > STILL &&
        change.some((value, unknown): boolean => value !== 0 && free[unknown] === 1),
      )) {
        const yielding: Float64Array | null = yieldRates(problem, kept, balance, right, bends, free);
        return [
          yielding === null ? rates : eased.map((rate: number, unknown: number): number => rate + yielding[unknown]!),
          true,
        ];
      }
    }
    const program = takeStaged(rankRates(asked, bends, centre), findings);
    if (program === null) return [centre, false];
    return [
      program.step.map(
        (change: number, unknown: number): number => change + centre[unknown]!,
      ),
      program.stopped === "settled",
    ];
  };

  const [rates, settled] = find(base);
  return {
    pose: ratePose(problem, state.pose, rates),
    answers: answerSpeeds(problem, asked, bends, rates),
    settled,
  };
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
}
