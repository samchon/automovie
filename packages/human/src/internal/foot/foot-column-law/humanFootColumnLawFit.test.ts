import type { IAutoMovieHumanFootColumnLaw } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanFootColumnLawFit } from "./humanFootColumnLawFit";

const TOLERANCE: number = 1e-9;

describe("humanFootColumnLawFit", () => {
  test("holds one knot's value at every height", () => {
    const law: IAutoMovieHumanFootColumnLaw.FitResult = humanFootColumnLawFit([0.8], [0.25]);
    assert.equal(law(0), 0.25);
    assert.equal(law(3), 0.25);
  });

  test("draws the line through two knots", () => {
    const law: IAutoMovieHumanFootColumnLaw.FitResult = humanFootColumnLawFit([1, 3], [2, 6]);
    near(law(1), 2);
    near(law(3), 6);
    near(law(0), 0);
  });

  test("recovers a quadratic exactly from its own samples", () => {
    const q: (h: number) => number = (h: number): number => 2 + 3 * h - h * h;
    const heights: number[] = [0.7, 0.8, 0.9, 1, 1.1];
    const law: IAutoMovieHumanFootColumnLaw.FitResult = humanFootColumnLawFit(heights, heights.map(q));
    for (const h of [0.5, 0.85, 1.4]) near(law(h), q(h));
  });

  test("leaves residuals orthogonal to 1, h and h^2: the least-squares normal equations", () => {
    const knots: [number, number][] = [
      [0.7, 0.29],
      [0.75, 0.277],
      [0.8, 0.258],
      [0.85, 0.255],
      [0.9, 0.252],
      [0.95, 0.253],
      [1, 0.244],
    ];
    const law: IAutoMovieHumanFootColumnLaw.FitResult = humanFootColumnLawFit(
      knots.map(([h]: [number, number]): number => h),
      knots.map(([, v]: [number, number]): number => v),
    );
    for (let k: number = 0; k <= 2; k++) {
      const moment: number = knots.reduce(
        (sum: number, [h, v]: [number, number]): number => sum + (v - law(h)) * h ** k,
        0,
      );
      near(moment, 0);
    }
  });

  test("falls back to the least-squares line when all but two heights coincide", () => {
    // Heights 1, 1, 1, 2 hold no curvature; the line through the means:
    // slope sum(x v) / sum(x^2) about the mean height 1.25.
    const law: IAutoMovieHumanFootColumnLaw.FitResult = humanFootColumnLawFit([1, 1, 1, 2], [1, 2, 3, 5]);
    near(law(1.25), 11 / 4);
    near(law(2), 11 / 4 + 0.75 * (2.25 / 0.75));
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= TOLERANCE, `${actual} vs ${expected}`);
}
