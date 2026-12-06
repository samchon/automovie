import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shortRadiusReason } from "./shortRadiusReason";

describe("shortRadiusReason", () => {
  test("states the path radius as the inverse curvature beside the rear distance", () => {
    assert.equal(
      shortRadiusReason(3, 0.5),
      "the trajectory radius 2 m is shorter than the 3 m from the trajectory point to the rear axle",
    );
  });
});
