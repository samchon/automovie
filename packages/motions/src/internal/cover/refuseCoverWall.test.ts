import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { refuseCoverWall } from "./refuseCoverWall";

describe("refuseCoverWall", () => {
  test("refuses a missing cover wall as an affordance with its staging fix", () => {
    const refusal = refuseCoverWall("cover.wall", "fence", "a fence is not a wall");
    assert.ok(refusal instanceof AutoMovieMotionHumanRefusal);
    assert.equal(refusal.kind, "affordance");
    assert.equal(refusal.axis, "cover.wall");
    assert.equal(refusal.value, "fence");
    assert.equal(refusal.reason, "a fence is not a wall");
    assert.equal(
      refusal.fix,
      "stage the performer against a fixed wall, window or door within reach",
    );
  });
});
