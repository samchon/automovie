import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionClock } from "@automovie/interface";

import { motionClock } from "../../phase-clock/motionClock";
import type { IPrepareKneelClock } from "./prepare-kneel-clock/IPrepareKneelClock";
import { prepareKneelClock } from "./prepareKneelClock";

test("changes kneel phase at the exact shared instant", () => {
  const clock: IAutoMovieMotionClock = motionClock(3, [
    { name: "step", time: 0 },
    { name: "lower", time: 1 },
    { name: "settle", time: 2 },
  ]);
  const step: IPrepareKneelClock = { name: "step" };
  const lower: IPrepareKneelClock = { name: "lower" };
  const settle: IPrepareKneelClock = { name: "settle" };
  const read: ReturnType<typeof prepareKneelClock<IPrepareKneelClock>> =
    prepareKneelClock(clock, [step, lower, settle]);

  // These dyadic shares are exactly representable, including the eased
  // quarter. Preserve zero tolerance at both ends and between them.
  function check(
    time: number,
    phase: IPrepareKneelClock,
    index: number,
    linear: number,
    u: number,
  ): void {
    const result: ReturnType<typeof read> = read(time);
    assert.equal(result.phase, phase);
    assert.equal(result.index, index);
    assert.ok(nclose(result.linear, linear, 0));
    assert.ok(nclose(result.u, u, 0));
  }
  check(-0.25, step, 0, 0, 0);
  // The minimum-jerk polynomial at one quarter of the phase is 0.103515625.
  check(0.25, step, 0, 0.25, 0.103515625);
  assert.equal(read(1 - 2e-9).phase, step);
  assert.equal(read(1 - 0.5e-9).phase, step);
  assert.equal(read(1 - Number.EPSILON / 2).phase, step);
  check(1, lower, 1, 0, 0);
  check(1.5, lower, 1, 0.5, 0.5);
  check(3.25, settle, 2, 1, 1);
});

test("prepares only one linear interval per phase for arbitrary reads", () => {
  const phases: IPrepareKneelClock[] = [{ name: "step" }, { name: "lower" }];
  for (const boundary of [1, 2]) {
    const base: IAutoMovieMotionClock = motionClock(3, [
      { name: "step", time: 0 },
      { name: "lower", time: boundary },
    ]);
    let times: number = 0;
    let intervals: number = 0;
    let eased: number = 0;
    const clock: IAutoMovieMotionClock = {
      ...base,
      time(name: string): number {
        ++times;
        return base.time(name);
      },
      linear(start: string, end: string): (t: number) => number {
        ++intervals;
        return base.linear(start, end);
      },
      ratio(start: string, end: string): (t: number) => number {
        ++eased;
        return base.ratio(start, end);
      },
    };
    const read: ReturnType<typeof prepareKneelClock<IPrepareKneelClock>> =
      prepareKneelClock(clock, phases);
    for (const t of [3, 1.5, 0, 1.5, 2, 1])
      assert.equal(read(t).index, t < boundary ? 0 : 1);
    assert.equal(times, phases.length);
    assert.equal(intervals, phases.length);
    assert.equal(eased, 0);
  }
});
