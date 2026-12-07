import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalTargetInterval } from "@automovie/interface";

import { preparePhysicalTargetIntervalFraction } from "./preparePhysicalTargetIntervalFraction";

describe("preparePhysicalTargetIntervalFraction", () => {
  test("runs from the plan start to step/rate", () => {
    const plan: IAutoMoviePhysicalTargetInterval.IPlan = {
      step: 4,
      revision: 0,
      start: 0.25,
      from: {},
      targets: {},
    };
    // End 4/4 = 1 s; duration 0.75 s.
    const fraction = preparePhysicalTargetIntervalFraction(plan, 4);
    assert.equal(fraction(0.25), 0);
    assert.equal(fraction(0.625), 0.5);
    assert.equal(fraction(1), 1);
  });
});
