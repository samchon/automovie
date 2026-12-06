import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { firstFrameAtOrAfter } from "./firstFrameAtOrAfter";

const NTSC: IAutoMovieProductionFrameRate = { numerator: 30000, denominator: 1001 };

describe("firstFrameAtOrAfter", () => {
  test("answers the smallest frame whose exact boundary is at or after the time", () => {
    const rate: IAutoMovieProductionFrameRate = { numerator: 24, denominator: 1 };
    assert.equal(firstFrameAtOrAfter(0, rate), 0);
    assert.equal(firstFrameAtOrAfter(0.5, rate), 12);
    assert.equal(firstFrameAtOrAfter(0.5 + 1e-12, rate), 13);
    assert.equal(firstFrameAtOrAfter(0.5 - 1e-12, rate), 12);
  });

  test("settles every NTSC boundary on the exact boundary second", () => {
    for (let frame: number = 0; frame < 2000; frame++) {
      const boundary: number = (frame * NTSC.denominator) / NTSC.numerator;
      assert.equal(firstFrameAtOrAfter(boundary, NTSC), frame);
    }
  });

  test("answers null when no safe-integer frame can own the time", () => {
    assert.equal(
      firstFrameAtOrAfter(Number.MAX_SAFE_INTEGER, { numerator: 24, denominator: 1 }),
      null,
    );
  });
});
