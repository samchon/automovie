
import assert from "node:assert/strict";
import { test } from "vitest";
import { atLeast } from "./atLeast";

void test("accepts the limit itself and refuses a value below it", (): void => {
  assert.doesNotThrow(() => atLeast(2, 2, "variants"));
  assert.throws(() => atLeast(1.5, 2, "variants"), /^Error: variants must be >= 2$/);
});
