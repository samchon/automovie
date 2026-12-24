import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sampleLaw } from "./sampleLaw";

describe("sampleLaw", (): void => {
  test("a line between two samples of a curve misses it by no more than was asked", (): void => {
    const law = (at: number): number => at * at / 10;
    const samples = sampleLaw(0, 30, law, 0.05);
    assert.deepEqual([samples[0], samples[samples.length - 1]], [{ at: 0, value: 0 }, { at: 30, value: 90 }]);
    for (let index: number = 1; index < samples.length; ++index) {
      const [low, high] = [samples[index - 1]!, samples[index]!];
      // The chord of a parabola is farthest from it in the middle.
      const middle: number = (low.at + high.at) / 2;
      assert.ok(Math.abs((low.value + high.value) / 2 - law(middle)) <= 0.05 + 1e-9);
    }
  });

  test("a straight law needs its two ends, and a jump ends the halving", (): void => {
    assert.equal(sampleLaw(-5, 5, (at) => 3 * at, 0.01).length, 2);
    const samples = sampleLaw(0, 10, (at) => (at < 3.3 ? 0 : 1), 0.01);
    const jump: number = samples.findIndex(({ value }) => value === 1);
    assert.ok(samples[jump]!.at - samples[jump - 1]!.at <= 0.01 && samples.length < 60);
  });
});
