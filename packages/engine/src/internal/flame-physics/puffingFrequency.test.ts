import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { puffingFrequency } from "./puffingFrequency";

describe("puffingFrequency", () => {
  test("follows f = 1.5 / sqrt(D) for a pool fire's diameter in metres", () => {
    // Cetegen and Ahmed (1993): 1.5 Hz at 1 m, half that at 4 m.
    assert.equal(puffingFrequency(1), 1.5);
    assert.equal(puffingFrequency(4), 0.75);
  });
});
