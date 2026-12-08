import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { AutoMovieMotionHumanBase, AutoMovieMotionHumanRefusal } from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanBase.handToFace", () => {
  /**
   * Lay a hand-to-face task on its own clock and refuse what it cannot run.
   *
   * Scenarios:
   *
   * 1. A mimed `read` is one `task` span closing at the base's end; the base
   *    publishes `atSheet` inside it.
   * 2. A given 4 s hold lengthens the span by the difference from the row's
   *    3 s reading hold.
   * 3. A negative hold refuses `parameter`.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the clock, the arrival cue and the refusal.
   * @evidence contracts/development/testing.md#behavioral-verification The public command prepares a standing performer's task and returns typed refusals.
   * @evidence contracts/development/testing.md#independent-expectations The reading row holds 3 s, so a 4 s hold adds 1 s.
   */
  test("lays the task on its clock and refuses a negative hold", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const read = AutoMovieMotionHumanBase.handToFace(context, { kind: "read" });
    assert.equal(read.phases.time("task"), read.phases.end);
    const at = read.base.events.find((e) => e.name === "atSheet");
    assert.ok(at !== undefined && at.time > 0 && at.time < read.phases.end, "atSheet inside the task");

    const long = AutoMovieMotionHumanBase.handToFace(context, { kind: "read", hold: 4 });
    assert.ok(Math.abs(long.phases.end - read.phases.end - 1) < 0.02, `4 s hold: ${long.phases.end} vs ${read.phases.end}`);

    const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanBase.handToFace(context, { kind: "read", hold: -1 }),
    );
    assert.equal(refused?.kind, "parameter");
  });
});
