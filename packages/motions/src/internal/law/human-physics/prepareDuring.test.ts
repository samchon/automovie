import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDuring } from "./prepareDuring";

describe("prepareDuring", () => {
  const window: NonNullable<IAutoMovieMotionHumanBalance.Window> = {
    by: "trunk",
    start: 1,
    end: 3,
    weight: 1,
    ramp: { in: 0, out: 0 },
  };

  test("reads no window during anything without one", () => {
    assert.equal(prepareDuring(null)(0, 10), null);
  });

  test("reads no window during a span it does not meet", () => {
    assert.equal(prepareDuring(window)(3, 5), null);
    assert.equal(prepareDuring(window)(0, 1), null);
  });

  test("keeps the window itself during a span that covers it", () => {
    assert.equal(prepareDuring(window)(0, 10), window);
    assert.equal(prepareDuring(window)(1, 3), window);
  });

  test("narrows the window to the shared phase of a partial span", () => {
    assert.deepEqual(prepareDuring(window)(2, 5), {
      ...window,
      phase: { start: 2, end: 3 },
    });
    assert.deepEqual(
      prepareDuring({ ...window, phase: { start: 1.5, end: 2.5 } })(0, 2),
      { ...window, phase: { start: 1.5, end: 2 } },
    );
  });
});
