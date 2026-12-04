import type { IAutoMovieMotionHumanBalanceWindow } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  prepareHumanPostureCorrectionMarks,
} from "../../internal/walking-terrain/posture-correction/prepareHumanPostureCorrectionMarks";

describe("prepareHumanPostureCorrectionMarks", () => {
  test("keeps contact boundaries and supplied in-window marks", () => {
    const WINDOW: IAutoMovieMotionHumanBalanceWindow = {
      by: "hips",
      weight: 1,
      start: 1,
      end: 3,
      ramp: { in: 0.5, out: 0.5 },
      phase: { start: 1.8, end: 2.4 },
    };

    assert.deepEqual(
      prepareHumanPostureCorrectionMarks(WINDOW, [2.4, 3.2, 1]),
      [1.5, 1.8, 2.4, 2.5],
      "the forced knots",
    );
  });

  test("clamps the mark inventory to the correction window", () => {
    const window: IAutoMovieMotionHumanBalanceWindow = {
      by: "hips",
      weight: 1,
      start: 1,
      end: 3,
      ramp: { in: 0.5, out: 0.5 },
    };

    assert.deepEqual(
      prepareHumanPostureCorrectionMarks(window, [2.2, 0.5]),
      [1.5, 2.2, 2.5],
      "the forced knots",
    );
  });
});
