import assert from "node:assert/strict";
import { test } from "vitest";
import { ordered } from "./ordered";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

test("admits an instant after the one before it, equal only when not strict", () => {
  assert.doesNotThrow(() => ordered("until", 0.2, 0.3, true));
  assert.doesNotThrow(() => ordered("until", 0.2, 0.2, false));
  assert.throws(
    () => ordered("until", 0.2, 0.2, true),
    (error: unknown): boolean =>
      isHumanMotionAbort(error) &&
      error.axis === "until" &&
      error.feasible?.kind === "range" &&
      error.feasible.minimum === 0.2 &&
      error.feasible.open === "minimum",
  );
  assert.throws(
    () => ordered("at", 0.5, 0.4, false),
    (error: unknown): boolean =>
      isHumanMotionAbort(error) &&
      error.feasible?.kind === "range" &&
      !("open" in error.feasible),
  );
});
