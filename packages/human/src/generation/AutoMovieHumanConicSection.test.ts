import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { IAutoMovieViewChain } from "@automovie/interface";

import { AutoMovieHumanConicSection } from "../index";

describe("Conic section curvature matching", () => {
  const input: IAutoMovieViewChain.IInput = {
    points: [
      [3, 0],
      [0, 2],
      [-3, 0],
      [0, -2],
    ],
    tangents: [
      [0, 1],
      [-1, 0],
      [0, -1],
      [1, 0],
    ],
    shoulders: [0.45, 0.45, 0.5, 0.25],
  };
  const layout = AutoMovieHumanConicSection.limb(0);

  it("preserves the shoulders at zero share", () => {
    assert.deepEqual(
      AutoMovieHumanConicSection.matchShoulders(input, layout, 3, 0),
      [0.5, 0.25],
    );
  });

  it("matches the closing pair at their geometric-mean curvature", () => {
    const before: IAutoMovieViewChain.IInput = structuredClone(input);
    const shoulders: [number, number] =
      AutoMovieHumanConicSection.matchShoulders(input, layout, 3, 1);

    // Each triangle contributes 6 / 3³ at this junction. The weights 1 and
    // 1/3 therefore meet at weight 1 / sqrt(3).
    const expected: number = 1 / (1 + Math.sqrt(3));
    for (const shoulder of shoulders)
      assert.ok(Math.abs(shoulder - expected) < 1e-12);
    assert.deepEqual(input, before);
  });
});
