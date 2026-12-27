import assert from "node:assert/strict";
import { test } from "vitest";

import { bindHumanBrowHairs } from "./bindHumanBrowHairs";

test("a brow uses the depth at the hair regardless of triangle corner order", () => {
  const positions = [0.02, 0, 0, 0, 0, 0.02, 0, 0.02, 0];
  for (const indices of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
    const samples = new Float64Array([0.005, 0.007, 0, 0.015, 0.002, 0]);
    const { corners, weights, missing } = bindHumanBrowHairs({ positions, indices }, samples, 1, 0);
    assert.equal(missing, 0);
    for (const [i, expected] of [0.008, 0.003].entries()) {
      let depth = 0;
      for (let k = 3 * i; k < 3 * i + 3; ++k) depth += positions[3 * corners[k]!]! * weights[k]!;
      assert.ok(Math.abs(depth - expected) < 1e-12);
    }
    const one = new Float64Array([0.001, 0.001, 0]);
    assert.equal(bindHumanBrowHairs({ positions, indices }, one, 1, 0, 0.01).missing, 1);
    assert.equal(bindHumanBrowHairs({ positions, indices }, one, 1, 0).missing, 0);
  }
});
