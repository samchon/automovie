import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareDuring } from "./prepareDuring";
import { prepareIntersects } from "./prepareIntersects";
import { prepareWeightAt } from "./prepareWeightAt";

const window: NonNullable<IAutoMovieMotionHumanBalance.Window> = {
  by: "hips",
  start: 1,
  end: 3,
  weight: 0.8,
  ramp: { in: 0.5, out: 1 },
};

describe("prepareWeightAt", () => {
  test("eases in and out by minimum jerk and holds the weight between", () => {
    const weightAt = prepareWeightAt(window);
    // Minimum jerk 10u^3 - 15u^4 + 6u^5 is 1/2 at u = 1/2.
    const cases: [number, number][] = [
      [0.999, 0],
      [1, 0],
      [1.25, 0.4],
      [1.5, 0.8],
      [2, 0.8],
      [2.5, 0.4],
      [3, 0],
    ];
    for (const [t, weight] of cases) assert.equal(weightAt(t), weight);
  });

  test("weighs nothing outside a phase or without a window", () => {
    const phased = prepareWeightAt({ ...window, phase: { start: 1.8, end: 2.2 } });
    assert.equal(phased(1.7), 0);
    assert.equal(phased(1.8), 0.8);
    assert.equal(phased(2.2), 0);
    assert.equal(prepareWeightAt(null)(2), 0);
  });
});

describe("prepareIntersects", () => {
  test("meets an interval sharing positive time or an instant of positive weight", () => {
    const intersects = prepareIntersects(window);
    assert.equal(intersects(0, 1), false);
    assert.equal(intersects(0, 1.0001), true);
    assert.equal(intersects(3, 4), false);
    // An instant meets where the window weighs something.
    assert.equal(intersects(2, 2), true);
    assert.equal(intersects(1, 1), false);
    assert.equal(prepareIntersects(null)(0, 10), false);
  });
});

describe("prepareDuring", () => {
  test("returns the window itself over a span that covers it", () => {
    assert.equal(prepareDuring(window)(0, 4), window);
  });

  test("narrows the window to the shared phase of a span", () => {
    assert.deepEqual(prepareDuring(window)(2, 4), {
      ...window,
      phase: { start: 2, end: 3 },
    });
    // A phase already set narrows further.
    const phased = { ...window, phase: { start: 1.5, end: 2.5 } };
    assert.deepEqual(prepareDuring(phased)(2, 4), {
      ...window,
      phase: { start: 2, end: 2.5 },
    });
  });

  test("returns none for a span the window does not meet", () => {
    assert.equal(prepareDuring(window)(3, 4), null);
    assert.equal(prepareDuring(null)(0, 4), null);
  });
});
