import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalBalanceDuration } from "./physicalBalanceDuration";
import { preparePhysicalBalanceUntil } from "./preparePhysicalBalanceUntil";

describe("preparePhysicalBalanceUntil", () => {
  const scope = (
    fields: Partial<AutoMovieEnginePhysicalBalance.IAssessment>,
  ): AutoMovieEnginePhysicalBalance.IAssessment =>
    ({ input: {}, spent: 0, ...fields }) as AutoMovieEnginePhysicalBalance.IAssessment;

  test("adds the ramp and the landing to the swing, less what is spent", () => {
    const until = preparePhysicalBalanceUntil(
      scope({
        timing: { ramp: 0.1, acceleration: 2, height: 0.05, landing: 0.05 },
        spent: 0.12,
      }),
    );
    const expected: number = 0.1 + physicalBalanceDuration(0.4, 0.05, 2) + 0.05 - 0.12;
    assert.ok(Math.abs(until(0.4) - expected) < 1e-12);
  });

  test("reads an absent ramp and landing as none", () => {
    const until = preparePhysicalBalanceUntil(
      scope({
        input: { swingDuration: 0.5 } as AutoMovieEnginePhysicalBalance.IAssessment["input"],
        spent: 0.2,
      }),
    );
    assert.ok(Math.abs(until(1) - 0.3) < 1e-12);
  });

  test("never reports a negative time left", () => {
    const until = preparePhysicalBalanceUntil(
      scope({
        input: { swingDuration: 0.5 } as AutoMovieEnginePhysicalBalance.IAssessment["input"],
        spent: 2,
      }),
    );
    assert.equal(until(1), 0);
  });
});
