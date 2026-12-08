import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareBlendHumanJointPair } from "./prepareBlendHumanJointPair";

describe("prepareBlendHumanJointPair", () => {
  test("clips ratios outside [0, 1] to the exact endpoint tuples and interpolates fixed-freedom angles linearly", () => {
    const pair = prepareBlendHumanJointPair(null);
    const from: readonly [number, number, number] = [10, -20, 5];
    const to: readonly [number, number, number] = [50, 20, -15];
    const read = pair(from, to);

    assert.equal(read(-0.2), from);
    assert.equal(read(0), from);
    assert.equal(read(1), to);
    assert.equal(read(1.4), to);

    const quarter = read(0.25);
    assert.deepEqual(quarter, [20, -10, 0]);
    assert.notEqual(quarter, read(0.25));
  });
});
