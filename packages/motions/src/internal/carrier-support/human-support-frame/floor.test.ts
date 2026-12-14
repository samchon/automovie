import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";

import { floor } from "./floor";

describe("floor", () => {
  test("raises the floor with the planted soles and drops it to the ground with none", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const high = motionActionContext(body, {}, { at: { x: 0, y: 0.5, z: 0 } });
    assert.ok(Math.abs(floor(body, high.entry) - (floor(body, context.entry) + 0.5)) <= 1e-9);
    const lifted: IAutoMovieMotionHumanEntryState = {
      ...context.entry,
      feet: {
        left: { ...context.entry.feet.left, planted: false },
        right: { ...context.entry.feet.right, planted: false },
      },
    };
    assert.equal(floor(body, lifted), 0);
  });
});
