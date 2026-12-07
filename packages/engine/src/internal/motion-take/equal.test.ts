import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { equal } from "./equal";

describe("equal", () => {
  test("accepts an identical value", () => {
    equal("seed", "a", "a");
    equal("n", 1, 1);
  });
  test("refuses a changed value by strict identity", () => {
    assert.throws(() => equal("files[a].sha256", "x", "y"), { message: "take-provenance: files[a].sha256 changed since save" });
    assert.throws(() => equal("n", 1, "1"));
  });
});
