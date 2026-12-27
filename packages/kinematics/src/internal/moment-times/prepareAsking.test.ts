import type { IAutoMovieResolvedDuration, IAutoMovieResolvedMoment } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentGround } from "./IMomentGround";
import { beginPlan } from "./beginPlan";
import { prepareAsking } from "./prepareAsking";
import { prepareGround } from "./prepareGround";

const FIRST = { path: ["first"], passes: [] };
const SECOND = { path: ["second"], passes: [] };

const moment = (statement: IAutoMovieResolvedMoment["statement"], second: number | null = null): IAutoMovieResolvedMoment =>
  ({ statement, side: "at", second, between: null, shift: 0 });
const pass = (from: number, to: number, statement: IAutoMovieResolvedDuration["statement"]): IAutoMovieResolvedDuration =>
  ({ from, to, least: 1, most: 1, prefers: null, statement, limit: null });

/** The staging lasts from 0 to 1. The first statement goes from 2 to 3, the second begins 1 s behind it, and 5 calls off. */
const moments: readonly IAutoMovieResolvedMoment[] = [
  moment(null, 0), moment(null, 9), moment(FIRST), moment(FIRST), moment(SECOND), moment(null, 4), { ...moment(null), between: { from: 3, to: 4, share: 0.5 } },
];
const durations: readonly IAutoMovieResolvedDuration[] = [pass(0, 2, FIRST), pass(2, 3, FIRST), pass(3, 4, SECOND), pass(3, 1, null), pass(4, 1, null)];
const cuts: readonly AutoMovieKinematicsMomentTimes.ICut[] = [{ moment: 5, from: 2, to: 3 }];

function ask(props: Pick<AutoMovieKinematicsMomentTimes.IProps, "cuts" | "events">) {
  const all: AutoMovieKinematicsMomentTimes.IProps = { moments, durations, tolerance: 1e-3, wanted: [], ...props };
  const ground: IMomentGround = prepareGround(all);
  return prepareAsking(all, ground, beginPlan(all, ground));
}

test("a moment waits along the durations of its owner and at a share of two", (): void => {
  const { own, waits } = prepareGround({ moments, durations });
  // The staging itself asks that both end within it, and its end waits for nothing.
  assert.deepEqual(own, [true, true, true, true, true]);
  assert.deepEqual(waits, [[2], [], [3], [4, 6], [6], [], []]);
  // One that another statement asks for is no reason to wait.
  const foreign = prepareGround({ moments, durations: [pass(3, 4, FIRST)] });
  assert.deepEqual([foreign.own, foreign.waits[3]], [[false], [6]]);
});

test("what will be called off does not have to end within the staging, and neither has what waits for it", (): void => {
  assert.deepEqual(ask({ cuts, events: [] }), {
    never: [false, false, false, false, false, false, false],
    asks: [true, true, true, false, false],
  });
  assert.deepEqual(ask({ cuts: [], events: [] }).asks, [true, true, true, true, true]);
});

test("what waits for an event that does not happen never comes, and what it calls off stays", (): void => {
  const { never, asks } = ask({ cuts, events: [{ moment: 5, second: null }] });
  assert.deepEqual(never, [false, false, false, false, false, true, false]);
  assert.deepEqual(asks, [true, true, true, true, true]);
  assert.deepEqual(ask({ cuts: [], events: [{ moment: 3, second: null }] }).never, [false, false, false, true, true, false, true]);
});
