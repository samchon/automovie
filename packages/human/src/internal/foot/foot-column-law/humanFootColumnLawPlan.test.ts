import type { IAutoMovieHumanFootColumnLaw } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanFootColumnLawPlan } from "./humanFootColumnLawPlan";

const TOLERANCE: number = 1e-9;

describe("humanFootColumnLawPlan", () => {
  test("fits the along and across places separately over the same heights", () => {
    // Along rises as a line, across falls as a different line: a swapped or
    // shared fit would read one in place of the other.
    const plan: IAutoMovieHumanFootColumnLaw.IPlan = humanFootColumnLawPlan(
      [0.8, 1, 1.2],
      [0.2, 0.3, 0.4],
      [0.9, 0.7, 0.5],
    );
    assert.ok(Math.abs(plan.along(1.1) - 0.35) <= TOLERANCE);
    assert.ok(Math.abs(plan.across(1.1) - 0.6) <= TOLERANCE);
  });
});
