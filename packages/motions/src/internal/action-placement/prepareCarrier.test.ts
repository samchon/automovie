import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import type { ICarrier } from "./ICarrier";
import { prepareCarrier } from "./prepareCarrier";

test("alignment binds one support clock per committed prefix and reads each trial time", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const actor: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const prior: IAutoMovieMotionHumanSegment = actor.segments[0]!;
  const entries: IAutoMovieScheduleEntry[] = [state.schedule.entries[0]!];
  const intent: IAutoMovieIntent = { subject: "actor", capability: "stand" };
  let clocks: number = 0;
  const person: IAutoMovieMotionHumanSegment.IPerson = {
    ...actor,
    segments: [{
      ...prior,
      motion: {
        ...prior.motion,
        get events(): IAutoMovieMotionHumanSegment["motion"]["events"] {
          ++clocks;
          return prior.motion.events;
        },
      },
    }],
  };
  const read: ReturnType<typeof prepareCarrier> = prepareCarrier(
    state, person, intent, entries, false,
  );
  function at(time: number): ICarrier {
    const result: ReturnType<typeof read> = read(time);
    assert.ok(result.success);
    return result.value;
  }
  const first: ICarrier = at(0.75);
  assert.equal(clocks, 1);
  state.clipped[entries[0]!.index] = 0.875;
  for (const time of [0.25, 0.5, 0.75]) {
    const current: ICarrier = at(time);
    assert.equal(current.entry, first.entry);
    assert.equal(current.previous?.end, 0.875);
    assert.equal(current.entry(time).time, time);
  }
  assert.equal(clocks, 1);
  entries.push({ ...state.schedule.entries[1]!, subject: "other" });
  const extended: ICarrier = at(0.5);
  assert.equal(extended.before, entries[0]);
  assert.equal(clocks, 2);
});

test("overlay trials reselect the carrier across a reverse cut and refuse before entry", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const actor: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const read: ReturnType<typeof prepareCarrier> = prepareCarrier(
    state,
    actor,
    { subject: "actor", capability: "stand" },
    state.schedule.entries,
    true,
  );
  const second: ReturnType<typeof read> = read(1);
  const first: ReturnType<typeof read> = read(0.75);
  assert.ok(second.success && first.success);
  assert.equal(second.value.previous, actor.segments[1]);
  assert.equal(first.value.previous, actor.segments[0]);
  assert.equal(read(-1).success, false);
  const again: ReturnType<typeof read> = read(0.5);
  assert.ok(again.success);
  assert.equal(again.value.entry, first.value.entry);
  assert.equal(again.value.entry(0.5).time, 0.5);
});
