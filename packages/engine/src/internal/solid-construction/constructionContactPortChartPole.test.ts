import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ConstructionContactPortVec2 } from "./ConstructionContactPortVec2";
import { constructionContactPortChartPole } from "./constructionContactPortChartPole";

describe("constructionContactPortChartPole", () => {
  const close = (actual: ConstructionContactPortVec2 | null, expected: ConstructionContactPortVec2): void => {
    assert.ok(actual !== null);
    assert.ok(Math.abs(actual![0] - expected[0]) < 1e-6 && Math.abs(actual![1] - expected[1]) < 1e-6, `${actual}`);
  };

  test("finds a square's centre", () => {
    close(constructionContactPortChartPole([[0, 0], [2, 0], [2, 2], [0, 2]]), [1, 1]);
  });

  test("finds a triangle's incentre, the deepest point of its edge half-planes", () => {
    // The 3-4-5 right triangle's inradius is (3 + 4 - 5) / 2 = 1.
    close(constructionContactPortChartPole([[0, 0], [4, 0], [0, 3]]), [1, 1]);
  });

  test("reads either orientation", () => {
    close(constructionContactPortChartPole([[0, 2], [2, 2], [2, 0], [0, 0]]), [1, 1]);
  });

  test("skips a repeated corner", () => {
    close(constructionContactPortChartPole([[0, 0], [2, 0], [2, 0], [2, 2], [0, 2]]), [1, 1]);
  });

  test("reads null for a polygon without area", () => {
    assert.equal(constructionContactPortChartPole([[0, 0], [1, 1], [2, 2]]), null);
  });
});
