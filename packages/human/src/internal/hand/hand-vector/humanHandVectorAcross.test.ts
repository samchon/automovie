import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanHandVectorAcross } from "./humanHandVectorAcross";

const TOLERANCE: number = 1e-12;

describe("humanHandVectorAcross", () => {
  test("drops the part along the heading and normalizes the rest", () => {
    near(humanHandVectorAcross([1, 2, 0], [1, 0, 0]), [0, 1, 0]);
    near(humanHandVectorAcross([3, 0, -4], [0, 1, 0]), [0.6, 0, -0.8]);
  });

  test("returns a unit vector orthogonal to the heading", () => {
    const t: AutoMovieVector3Tuple = [0, 0.6, 0.8];
    const across: AutoMovieVector3Tuple = humanHandVectorAcross([0.3, -2, 5], t);
    assert.ok(Math.abs(Math.hypot(...across) - 1) <= TOLERANCE);
    assert.ok(Math.abs(across[0] * t[0] + across[1] * t[1] + across[2] * t[2]) <= TOLERANCE);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? Number.NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
