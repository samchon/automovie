import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ballConstraint } from "./ballConstraint";

describe("ballConstraint", () => {
  const flexion = { min: -40, max: 170 };
  const abduction = { min: -30, max: 90 };
  const twist = { min: -90, max: 60 };

  test("keeps the clinical box and swing cone without a swing-twist range", () => {
    assert.deepEqual(ballConstraint(flexion, abduction, twist, 100), { flexion, abduction, twist, swingDeg: 100 });
  });

  test("adds a swing-twist range with its reach only when given", () => {
    const turn = { min: -45, max: 45 };
    assert.deepEqual(ballConstraint(flexion, abduction, twist, 100, turn).swingTwist, { twist: turn });
    assert.deepEqual(ballConstraint(flexion, abduction, twist, 100, turn, 120).swingTwist, { twist: turn, reach: 120 });
  });
});
