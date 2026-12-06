import type { AutoMovieVector3Tuple, IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrame } from "./humanLimbFrame";
import { humanLimbFrameNormal } from "./humanLimbFrameNormal";

const TOLERANCE: number = 1e-14;

describe("humanLimbFrame", () => {
  test("keeps the normal's direction and projects u into the section plane", () => {
    const frame: IAutoMovieLoftSectionFrame = humanLimbFrame([1, 2, 3], [0, 0, 2], [3, 4, 9]);
    assert.deepEqual(frame.origin, [1, 2, 3]);
    near(frame.u, [0.6, 0.8, 0]);
    // v = u x n with n = +z.
    near(frame.v, [0.8, -0.6, 0]);
  });

  test("builds an orthonormal section whose normal reads back as the given one", () => {
    const n: AutoMovieVector3Tuple = [1, -2, 2];
    const frame: IAutoMovieLoftSectionFrame = humanLimbFrame([0, 0, 0], n, [0.3, 0.9, -0.4]);
    const dot = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number =>
      a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    assert.ok(Math.abs(dot(frame.u, frame.u) - 1) <= TOLERANCE);
    assert.ok(Math.abs(dot(frame.v, frame.v) - 1) <= TOLERANCE);
    assert.ok(Math.abs(dot(frame.u, frame.v)) <= TOLERANCE);
    near(humanLimbFrameNormal(frame), [1 / 3, -2 / 3, 2 / 3]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
