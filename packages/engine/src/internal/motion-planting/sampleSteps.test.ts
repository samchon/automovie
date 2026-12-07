import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { sampleSteps } from "./sampleSteps";

describe("sampleSteps", () => {
  test("reads each sample's step from the previous one, zero first", () => {
    assert.deepEqual(sampleSteps([0, 0.5, 0.75, 2]), [0, 0.5, 0.25, 1.25]);
    assert.deepEqual(sampleSteps([]), []);
  });
});
