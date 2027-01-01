import type { IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPassState } from "../../leg-solving/IPassState";
import type { IPasses } from "../../leg-solving/IPasses";
import type { IPlayed } from "../../leg-solving/IPlayed";
import type { ITimed } from "../../leg-solving/ITimed";
import { playSteps } from "../../leg-solving/playSteps";
import { setTimes } from "../../schedule-setting/setTimes";
import { readDeclaration } from "../../staging-opening/readDeclaration";
import { layWays } from "../../way-playing/layWays";
import { bindPasses } from "../bindPasses";

/** Play a staging until no step asks for other times, with everything that was asked on the way. */
export function playRounds(staging: IAutoMovieStaging, observe?: (passes: IPasses) => IPasses): {
  readonly checked: IPlayed["checked"];
  readonly playedWays: ITimed["ways"];
  readonly timed: ITimed;
  readonly movement: IPlayed["movement"];
  /** What the played movement does not hold. */
  readonly violations: IPlayed["checked"]["violations"];
  /** What was told and missed, and what each round was given, for the message of a failure. */
  readonly detail: string;
} {
  const told: string[] = [];
  const base: IPasses = { ...bindPasses(), tell: ({ reason }) => { told.push(reason); } };
  const passes = observe?.(base) ?? base;
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const solve = (state: IPassState): IAutoMovieStagingResult<ITimed> => setTimes({ passes, ...declared, ways, state });
  let state: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map() };
  let timed: ITimed = valueOf(solve(state));
  const rounds: unknown[] = [];
  for (;;) {
    const answer: ReturnType<typeof playSteps> = playSteps(timed, state, solve);
    rounds.push({
      seconds: [...timed.schedule.seconds], open: timed.open, counts: [...state.counts],
      found: state.durations.map(({ statement, bound: { from, to, least } }) => [statement, from, to, least]),
      limits: [...state.limits].map(([step, asked]) => [step, asked.map(({ statement, bound: { from, to, least, prefers, limit } }) => [statement, from, to, least, prefers, limit])]),
    });
    if (answer.type !== "again") {
      const { movement, checked: { violations } } = answer;
      const curves = movement.pieces.map(({ interval, coordinates }) =>
        [interval, coordinates.map((one) => one === null ? null : [[...one.times], [...one.coefficients]])]);
      const misses = violations.map(({ of, interval, remains, certain }) => [of, interval, remains, certain]);
      return { timed, movement, checked: answer.checked, playedWays: answer.timed.ways, violations, detail: JSON.stringify({ told, misses, rounds, curves }) };
    }
    ({ timed, state } = answer);
  }
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
