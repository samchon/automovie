import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCrotchBindingRelease } from "./humanCrotchBindingRelease";

function near(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  for (const axis of [0, 1, 2] as const)
    assert(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${actual} differs from ${expected}`);
}

describe("humanCrotchBindingRelease", () => {
  test("projects the midline and fits the release before the knee ramp", () => {
    const hip: AutoMovieVector3Tuple = [0.125, 1, 0.125];
    const downAndIn: AutoMovieVector3Tuple = [0, -3 / 5, -4 / 5];
    // The midline is 0.25 m down the axis. With a 0.25 m knee ramp
    // in a 0.75 m thigh, one quarter metre is left for the full release.
    const fitted = humanCrotchBindingRelease(hip, downAndIn, 0.75, 0.75, 0.25, 0.1875, 0.0625);
    assert.equal(fitted.half, 0.125);
    near(fitted.at, [0.125, 0.775, -0.175]);
  });

  test("keeps the least release when the knee ramp leaves less room", () => {
    const hip: AutoMovieVector3Tuple = [0.125, 1, 0.125];
    const downAndIn: AutoMovieVector3Tuple = [0, -3 / 5, -4 / 5];
    const minimum = humanCrotchBindingRelease(hip, downAndIn, 0.75, 0.75, 0.4375, 0.1875, 0.0625);
    assert.equal(minimum.half, 0.0625);
    near(minimum.at, [0.125, 0.8125, -0.125]);
  });
});
