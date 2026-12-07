import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { refuse } from "./refuse";

describe("refuse", () => {
  test("reports the reason as a failure", () => {
    assert.deepEqual(refuse("joint 0 needs a positive length"), { success: false, reason: "joint 0 needs a positive length" });
  });
});
