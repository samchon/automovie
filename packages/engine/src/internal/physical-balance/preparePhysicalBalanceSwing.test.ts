import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import { physicalBalanceDuration } from "./physicalBalanceDuration";
import { preparePhysicalBalanceSwing } from "./preparePhysicalBalanceSwing";

describe("preparePhysicalBalanceSwing", () => {
  const scope = (
    fields: Partial<AutoMovieEnginePhysicalBalance.IAssessment>,
  ): AutoMovieEnginePhysicalBalance.IAssessment =>
    ({ input: {}, spent: 0, ...fields }) as AutoMovieEnginePhysicalBalance.IAssessment;

  test("times each distance from the swing's bounds", () => {
    const swing = preparePhysicalBalanceSwing(
      scope({ timing: { ramp: 0.1, acceleration: 2, height: 0.05 } }),
    );
    assert.equal(swing(0.4), physicalBalanceDuration(0.4, 0.05, 2));
  });

  test("keeps the declared duration without bounds", () => {
    const swing = preparePhysicalBalanceSwing(
      scope({
        input: { swingDuration: 0.45 } as AutoMovieEnginePhysicalBalance.IAssessment["input"],
      }),
    );
    assert.equal(swing(0.1), 0.45);
    assert.equal(swing(3), 0.45);
  });

  test("takes no time without bounds or a declared duration", () => {
    assert.equal(preparePhysicalBalanceSwing(scope({}))(1), 0);
  });
});
