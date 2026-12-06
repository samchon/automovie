import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanFitGoalsBounds } from "./humanFitGoalsBounds";

describe("humanFitGoalsBounds", () => {
  const points = [[{ bone: "hips" }], [{ bone: "spine" }], [{ bone: "chest" }]] as const;

  test("turns exact and ranged degrees into radian bounds", () => {
    assert.deepEqual(humanFitGoalsBounds({ points, degrees: { type: "exact", value: 90 } }), [Math.PI / 2, Math.PI / 2]);
    assert.deepEqual(humanFitGoalsBounds({ points, degrees: { type: "range", minimum: 45, maximum: 135 } }), [Math.PI / 4, (3 * Math.PI) / 4]);
  });

  test("refuses bounds outside the open interval from 0 to 180 degrees or out of order", () => {
    for (const degrees of [
      { type: "exact", value: 0 },
      { type: "exact", value: 180 },
      { type: "range", minimum: 100, maximum: 80 },
    ] as const)
      assert.throws(() => humanFitGoalsBounds({ points, degrees }));
    // The nearest admitted values beside them.
    assert.doesNotThrow(() => humanFitGoalsBounds({ points, degrees: { type: "range", minimum: 1e-9, maximum: 179.999 } }));
  });
});
