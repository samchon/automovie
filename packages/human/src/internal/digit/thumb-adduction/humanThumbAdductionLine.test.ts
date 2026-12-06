import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanThumbAdductionLine } from "./humanThumbAdductionLine";

const TOLERANCE: number = 1e-12;

describe("humanThumbAdductionLine", () => {
  test("takes the index line itself when it is clear", () => {
    const line: ReturnType<typeof humanThumbAdductionLine> = humanThumbAdductionLine([1, 0, 0], [0, 1, 0], (): boolean => true);
    assert.equal(line.share, 1);
    near(line.along, [0, 1, 0]);
  });

  test("scans back from the index line and stops at the first clear share", () => {
    // Clear only up to the bisector: share 0.5, the unit mean of both lines.
    const line: ReturnType<typeof humanThumbAdductionLine> = humanThumbAdductionLine(
      [1, 0, 0],
      [0, 1, 0],
      (along: AutoMovieVector3Tuple): boolean => along[1] <= along[0] + TOLERANCE,
    );
    assert.ok(Math.abs(line.share - 0.5) <= TOLERANCE);
    near(line.along, [Math.SQRT1_2, Math.SQRT1_2, 0]);
  });

  test("keeps the thumb's own direction at share 0 when no candidate is clear", () => {
    const own: AutoMovieVector3Tuple = [0, 0, 1];
    const line: ReturnType<typeof humanThumbAdductionLine> = humanThumbAdductionLine(own, [0, 1, 0], (): boolean => false);
    assert.equal(line.share, 0);
    assert.equal(line.along, own);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? Number.NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
