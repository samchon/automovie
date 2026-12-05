import type { IAutoMovieHumanHeadJet } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathJoined } from "./humanHeadMathJoined";

test("Joined head contour reproduces a quadratic from its end jets", () => {
  // f(y) = 2 + 0.5 y - 0.03 y^2 between y = 10 and y = 30.
  const f = (y: number): number => 2 + 0.5 * y - 0.03 * y * y;
  const jet = (y: number): IAutoMovieHumanHeadJet => ({
    value: f(y),
    slope: 0.5 - 0.06 * y,
    curvature: -0.06,
  });
  for (const y of [10, 13, 20, 27.5, 30])
    assert.ok(Math.abs(humanHeadMathJoined(jet(10), jet(30), 10, 30, y) - f(y)) < 1e-12);
});

test("Joined head contour is the smootherstep between two flat ends", () => {
  const lo: IAutoMovieHumanHeadJet = { value: 1, slope: 0, curvature: 0 };
  const hi: IAutoMovieHumanHeadJet = { value: 3, slope: 0, curvature: 0 };
  const t: number = 0.25;
  const s: number = 6 * t ** 5 - 15 * t ** 4 + 10 * t ** 3;
  assert.ok(Math.abs(humanHeadMathJoined(lo, hi, 0, 8, 2) - (1 + 2 * s)) < 1e-15);
  assert.equal(humanHeadMathJoined(lo, hi, 0, 8, 4), 2);
});

test("Joined head contour holds its end values beyond the span", () => {
  const lo: IAutoMovieHumanHeadJet = { value: 1, slope: 0.4, curvature: 0.1 };
  const hi: IAutoMovieHumanHeadJet = { value: 3, slope: -0.2, curvature: 0 };
  assert.equal(humanHeadMathJoined(lo, hi, 0, 8, -5), 1);
  assert.equal(humanHeadMathJoined(lo, hi, 0, 8, 20), 3);
});
