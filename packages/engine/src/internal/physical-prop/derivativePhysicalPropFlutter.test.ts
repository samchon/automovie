import type { IAutoMovieMotionTrajectoryInterval } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { derivativePhysicalPropFlutter } from "./derivativePhysicalPropFlutter";

describe("derivativePhysicalPropFlutter", () => {
  const knot = {
    startState: [0, 1],
    endState: [2, 1],
    first: [0.5, -1],
    last: [-0.25, 3],
  } as unknown as IAutoMovieMotionTrajectoryInterval;
  const width = 0.4;
  // The cubic Hermite position over the interval, in its own units.
  const position = (index: number, u: number): number =>
    (2 * u ** 3 - 3 * u ** 2 + 1) * knot.startState[index]! +
    (u ** 3 - 2 * u ** 2 + u) * width * knot.first[index]! +
    (-2 * u ** 3 + 3 * u ** 2) * knot.endState[index]! +
    (u ** 3 - u ** 2) * width * knot.last[index]!;

  test("starts and ends on the knot rates", () => {
    assert.equal(derivativePhysicalPropFlutter(knot, 0, 0, width), 0.5);
    assert.equal(derivativePhysicalPropFlutter(knot, 1, 1, width), 3);
  });

  test("differentiates the Hermite position by time", () => {
    for (const index of [0, 1])
      for (const u of [0.2, 0.5, 0.9]) {
        const h = 1e-6;
        const numeric = (position(index, u + h) - position(index, u - h)) / (2 * h * width);
        assert.ok(Math.abs(derivativePhysicalPropFlutter(knot, index, u, width) - numeric) < 1e-6);
      }
  });
});
