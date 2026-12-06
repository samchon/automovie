import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lastFrameAtOrBefore } from "./lastFrameAtOrBefore";

const NTSC: IAutoMovieProductionFrameRate = { numerator: 30000, denominator: 1001 };

describe("lastFrameAtOrBefore", () => {
  test("answers the largest frame whose exact boundary is at or before the time", () => {
    const rate: IAutoMovieProductionFrameRate = { numerator: 24, denominator: 1 };
    assert.equal(lastFrameAtOrBefore(0, rate), 0);
    assert.equal(lastFrameAtOrBefore(0.5, rate), 12);
    assert.equal(lastFrameAtOrBefore(0.5 - 1e-12, rate), 11);
    assert.equal(lastFrameAtOrBefore(0.5 + 1e-12, rate), 12);
  });

  test("owns each NTSC boundary second and the instant before it", () => {
    for (let frame: number = 1; frame < 2000; frame++) {
      const boundary: number = (frame * NTSC.denominator) / NTSC.numerator;
      assert.equal(lastFrameAtOrBefore(boundary, NTSC), frame);
      assert.equal(
        lastFrameAtOrBefore(boundary - Number.EPSILON * boundary * 4, NTSC),
        frame - 1,
      );
    }
  });

  test("answers null when no safe-integer frame can own the time", () => {
    assert.equal(
      lastFrameAtOrBefore(Number.MAX_SAFE_INTEGER, { numerator: 24, denominator: 1 }),
      null,
    );
  });
});
