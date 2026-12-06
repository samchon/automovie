import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { orbitAscentIntegratedMinimum } from "./orbitAscentIntegratedMinimum";

// One unit interval whose height (state component 1) is the cubic Hermite through the given ends and slopes.
const trajectory = (
  initial: number,
  terminal: number,
  first: number,
  last: number,
): IAutoMovieIntegrateMotionTrajectory.ITrajectory => ({
  start: 0,
  end: 1,
  h: 1,
  knots: 2,
  times: [0, 1],
  interval: () => ({
    start: 0,
    end: 1,
    startState: [0, initial],
    endState: [0, terminal],
    first: [0, first],
    last: [0, last],
  }),
  at: (): never => {
    throw new Error("unused");
  },
});

describe("orbitAscentIntegratedMinimum", (): void => {
  test("finds the interior minimum of a height that dips below the pad", (): void => {
    // h(u) = 6u^2 - 6u + 1 is lowest at u = 1/2, where it is -1/2.
    assert.equal(orbitAscentIntegratedMinimum(trajectory(1, 1, -6, 6), false), -0.5);
  });

  test("takes the knot heights when the Bezier hull proves the height positive", (): void => {
    // Control heights 1, 1 + 0/3, 2 - 3/3, 2 are all positive.
    assert.equal(orbitAscentIntegratedMinimum(trajectory(1, 2, 0, 3), false), 1);
  });

  test("leaves the launch pad's own height out of a departing first interval", (): void => {
    assert.equal(orbitAscentIntegratedMinimum(trajectory(0, 2, 3, 3), true), 2);
    assert.equal(orbitAscentIntegratedMinimum(trajectory(0, 2, 3, 3), false), 0);
  });

  test("has no bound for an overflowed height or slope", (): void => {
    assert.equal(orbitAscentIntegratedMinimum(trajectory(1, Infinity, 0, 0), false), Infinity);
    assert.equal(orbitAscentIntegratedMinimum(trajectory(1, 1, -Infinity, 0), false), Infinity);
  });
});
