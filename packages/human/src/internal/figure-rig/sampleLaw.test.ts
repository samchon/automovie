import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_JOINT_FOLLOWS } from "../humanoid-rom/HUMAN_JOINT_FOLLOWS";
import { ROW_MISS } from "./ROW_MISS";
import { girdleRows } from "./girdleRows";
import { readSwingRows } from "./readSwingRows";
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

  test("girdleRows places knots directly from the curvature bound within ROW_MISS", (): void => {
    const follow = HUMAN_JOINT_FOLLOWS[0]!;
    let directEvals: number = 0;
    const rows = girdleRows(follow, () => {
      ++directEvals;
    });
    const law = (raise: number): number => {
      const over: number = Math.max(0, raise - follow.after);
      return (follow.share * over * over) / (over + follow.ease);
    };
    // Verify accuracy across the full 0..180 degree range within ROW_MISS.
    for (let raise: number = 0; raise <= 180; raise += 0.5) {
      const exact: number = law(raise);
      const interpolated: number = readSwingRows(rows, raise - exact);
      assert.ok(
        Math.abs(interpolated - exact) <= ROW_MISS,
        `raise ${raise}: ${interpolated} vs ${exact}`,
      );
    }
    // Positive control: recursive/iterative bisection with sampleLaw evaluates significantly more points.
    let bisectionEvals: number = 0;
    const miss: number = ROW_MISS * (1 - follow.share);
    sampleLaw(Math.max(0, follow.after), 180, (raise) => {
      ++bisectionEvals;
      return law(raise);
    }, miss);
    assert.ok(directEvals <= 25, `expected <= 25 direct evaluations, got ${directEvals}`);
    assert.ok(
      bisectionEvals > directEvals * 2,
      `positive control expected > 2x direct (${directEvals}), got ${bisectionEvals}`,
    );
  });
});
