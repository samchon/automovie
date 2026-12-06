import { AutoMovieEngineKinematics } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFlexed } from "./prepareFlexed";

describe("prepareFlexed", () => {
  const most: number = AutoMovieEngineKinematics.getConstraint("spine", null)!.flexion!.max;

  test("keeps the angles at no share and reaches the range's end at the whole share", () => {
    const flexed = prepareFlexed("spine", [10, 5, -3]);
    assert.deepEqual(flexed(0), [10, 5, -3]);
    assert.deepEqual(flexed(1), [most, 5, -3]);
  });

  test("flexes linearly by the share of the room left, leaving abduction and twist", () => {
    const flexed = prepareFlexed("spine", [10, 5, -3]);
    assert.deepEqual(flexed(0.25), [10 + 0.25 * (most - 10), 5, -3]);
  });

  test("starts from a neutral joint when the posture gives no angles", () => {
    assert.deepEqual(prepareFlexed("spine")(1), [most, 0, 0]);
  });

  test("gives no room to a joint already past its range's end or without a range", () => {
    assert.deepEqual(prepareFlexed("spine", [most + 5, 1, 2])(1), [most + 5, 1, 2]);
    assert.deepEqual(prepareFlexed("hips", [7, 1, 2])(1), [7, 1, 2]);
  });
});
