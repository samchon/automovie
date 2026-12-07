import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { playbackRefusal } from "./playbackRefusal";

describe("playbackRefusal", () => {
  test("builds a refusal with no feasible range", () => {
    assert.deepEqual(playbackRefusal("scale", "placement.scale", 0, "Use a nonzero scale."), {
      success: false,
      type: "scale",
      axis: "placement.scale",
      value: 0,
      feasible: null,
      fix: "Use a nonzero scale.",
    });
  });
});
