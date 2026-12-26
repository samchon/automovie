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
export function playRounds(staging: IAutoMovieStaging): {
  readonly timed: ITimed;
  readonly movement: IPlayed["movement"];
  /** What was told and what each round was given, for the message of a failure. */
  readonly detail: string;
} {
  const told: string[] = [];
  const passes: IPasses = { ...bindPasses(), tell: ({ reason }) => { told.push(reason); } };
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
    });
    if (answer.type !== "again") {
      const { movement } = answer;
      const curves = movement.pieces.map(({ interval, coordinates }) =>
        [interval, coordinates.map((one) => one === null ? null : [[...one.times], [...one.coefficients]])]);
      return { timed, movement, detail: JSON.stringify({ told, rounds, curves }) };
    }
    ({ timed, state } = answer);
  }
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
