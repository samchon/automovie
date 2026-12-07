import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { preparePulse } from "./preparePulse";

describe("preparePulse", () => {
  test("rises to one at its peak and releases symmetrically", () => {
    assert.deepEqual([1, 2, 2.5, 4, 5.5, 6].map(preparePulse(2, 4, 6)), [0, 0, 5 / 32, 1, 5 / 32, 0]);
  });
});
