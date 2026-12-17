import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionCompilerEntry } from "../test/motions/motionCompilerEntry";
import { COURT_CONTEST_CUTS } from "./COURT_CONTEST_CUTS";
import { prepareHighHandContest } from "./prepareHighHandContest";

type Params = Pick<IAutoMovieMotionHumanBallSport.IParams, "at" | "manner">;

async function contest(params: Params): Promise<ReturnType<typeof prepareHighHandContest>> {
  const entry: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  return prepareHighHandContest({ ...entry, params });
}

test("a watched contest keeps the gaze's events out of the act", async (): Promise<void> => {
  const free: ReturnType<typeof prepareHighHandContest> = await contest({});
  const watched: ReturnType<typeof prepareHighHandContest> = await contest({ at: { x: 0, y: 3, z: 4 } });
  assert.ok(free.success && watched.success);
  const names: (events: readonly IAutoMovieMotionEvent[]) => string[] = (events: readonly IAutoMovieMotionEvent[]): string[] =>
    events.map((event: IAutoMovieMotionEvent): string => event.name);
  assert.deepEqual(names(watched.value.events), names(free.value.events));
  assert.equal(watched.value.decisive, "stroke");
  assert.equal(free.value.decisive, "stroke");
  // The gaze adds its own track over the same arms and crouch.
  assert.ok(watched.value.tracks.length > free.value.tracks.length);
});

test("each contest keeps the shared cuts and owns its follow-up window", async (): Promise<void> => {
  const first: ReturnType<typeof prepareHighHandContest> = await contest({});
  const second: ReturnType<typeof prepareHighHandContest> = await contest({});
  assert.ok(first.success && second.success);
  for (const key of Object.keys(COURT_CONTEST_CUTS) as (keyof typeof COURT_CONTEST_CUTS)[])
    if (key !== "any") assert.equal(first.value.interrupts[key], COURT_CONTEST_CUTS[key]);
  assert.equal(first.value.interrupts.any?.length, 1);
  assert.notEqual(first.value.interrupts, second.value.interrupts);
  assert.notEqual(first.value.interrupts.any, second.value.interrupts.any);
});
