import assert from "node:assert/strict";
import { test } from "node:test";

import { refuse } from "./refuse";

test("throws the continuation's reason as one sentence", () => {
  assert.throws(
    () => refuse("the source second must be nonnegative"),
    (error: unknown): boolean =>
      error instanceof Error &&
      error.message === "Human performance continuation: the source second must be nonnegative.",
  );
});
