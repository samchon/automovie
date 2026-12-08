import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanArmPlanned } from "@automovie/interface";

import { trajectoryArmGoalKnotted } from "./trajectoryArmGoalKnotted";

describe("trajectoryArmGoalKnotted", () => {
  test("returns the original span by identity when no events lie strictly inside the hold", () => {
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: 0,
      ready: 0.4,
      relax: 1.2,
      end: 1.6,
    };
    assert.equal(trajectoryArmGoalKnotted(span, []), span);
    assert.equal(
      trajectoryArmGoalKnotted(span, [0, 0.4, 0.4 + 5e-10, 1.2 - 5e-10, 1.2, 1.5]),
      span,
    );
  });

  test("merges interior events with existing knots in ascending order without duplicates", () => {
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: 0,
      ready: 0.4,
      relax: 1.2,
      end: 1.6,
      knots: [0.9, 0.6],
    };
    const knotted: IAutoMovieMotionHumanArmPlanned.ISpan =
      trajectoryArmGoalKnotted(span, [0.4, 1.0, 0.6, 0.75, 1.0, 1.2]);
    assert.notEqual(knotted, span);
    assert.deepEqual(knotted.knots, [0.6, 0.75, 0.9, 1.0]);
  });
});
