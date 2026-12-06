import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareIntersects } from "./prepareIntersects";

describe("prepareIntersects", () => {
  // A window from 1 s to 3 s at full weight with no ramps.
  const window: NonNullable<IAutoMovieMotionHumanBalance.Window> = {
    by: "hips",
    start: 1,
    end: 3,
    weight: 1,
    ramp: { in: 0, out: 0 },
  };

  test("meets nothing without a window", () => {
    assert.equal(prepareIntersects(null)(0, 10), false);
  });

  test("meets a span that shares time with the window", () => {
    const intersects = prepareIntersects(window);
    assert.equal(intersects(0, 2), true);
    assert.equal(intersects(2, 5), true);
    assert.equal(intersects(0, 10), true);
  });

  test("does not meet a span that only touches the window's ends", () => {
    const intersects = prepareIntersects(window);
    assert.equal(intersects(0, 1), false);
    assert.equal(intersects(3, 4), false);
  });

  test("meets an instant only where the window weighs it", () => {
    const intersects = prepareIntersects(window);
    assert.equal(intersects(2, 2), true);
    assert.equal(intersects(1, 1), true);
    // The window's end weighs nothing.
    assert.equal(intersects(3, 3), false);
    assert.equal(intersects(5, 5), false);
  });

  test("meets only the window's phase when it names one", () => {
    const intersects = prepareIntersects({
      ...window,
      phase: { start: 2, end: 2.5 },
    });
    assert.equal(intersects(1, 2), false);
    assert.equal(intersects(1.5, 2.25), true);
    assert.equal(intersects(2.5, 3), false);
    assert.equal(intersects(2.75, 2.75), false);
    assert.equal(intersects(2.25, 2.25), true);
  });
});
