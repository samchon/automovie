import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { prepareJudged } from "./prepareJudged";

function makeSpan(
  overrides: Partial<IAutoMovieMotionHumanAuditMotion.ISpan>,
  planOverrides: Partial<IAutoMovieMotionHumanAuditMotion.ISpan["plan"]> = {},
): IAutoMovieMotionHumanAuditMotion.ISpan {
  return {
    name: "act",
    offset: 2,
    entryTime: 2.5,
    end: 5,
    plan: {
      end: 3,
      contacts: [],
      ...planOverrides,
    },
    ...overrides,
  };
}

describe("prepareJudged", () => {
  test("never judges outside [entryTime, end) and honors an explicit span.physical override", () => {
    const forcedFalse = prepareJudged(
      makeSpan({ physical: false }, { physical: true }),
    );
    assert.equal(forcedFalse.at(3), false);

    const forcedTrue = prepareJudged(makeSpan({ physical: true }));
    assert.equal(forcedTrue.at(2.49), false);
    assert.equal(forcedTrue.at(2.5), true);
    assert.equal(forcedTrue.at(4.99), true);
    assert.equal(forcedTrue.at(5), false);
  });

  test("judges staged physical windows in action time and positive balanceWindow weights otherwise", () => {
    const windowed = prepareJudged(
      makeSpan({}, { physical: true, physicalWindow: { start: 1, end: 2 } }),
    );
    // Action time = t - 2, so [1, 2) corresponds to film seconds [3, 4).
    assert.equal(windowed.at(2.8), false);
    assert.equal(windowed.at(3), true);
    assert.equal(windowed.at(3.9), true);
    assert.equal(windowed.at(4), false);

    const balanced = prepareJudged(
      makeSpan(
        {},
        {
          balanceWindow: {
            by: "hips",
            start: 1,
            end: 2,
            weight: 0.8,
            ramp: { in: 0.2, out: 0.2 },
          },
        },
      ),
    );
    assert.equal(balanced.at(3), false);
    assert.equal(balanced.at(3.1), true);
    assert.equal(balanced.at(4), false);
  });
});
