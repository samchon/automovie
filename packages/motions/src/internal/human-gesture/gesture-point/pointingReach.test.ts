import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { POINT_REACH } from "./POINT_REACH";
import { pointingReach } from "./pointingReach";

describe("pointingReach", () => {
  test("adds a positive fingertip offset to the reaching share of the arm", async () => {
    for (const fixture of ["m-average", "f-small"] as const) {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody(fixture);
      const arm: number = POINT_REACH * (body.measure.upperArm + body.measure.forearm);
      for (const side of ["left", "right"] as const) {
        const tip: number = pointingReach(body, side) - arm;
        assert.ok(tip > 0 && tip < body.measure.forearm, `${fixture} ${side}: ${tip}`);
      }
    }
  });

  test("reaches farther on the larger body and equally with either hand", async () => {
    const large: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const small: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    assert.ok(pointingReach(large, "right") > pointingReach(small, "right"));
    assert.ok(nclose(pointingReach(large, "left"), pointingReach(large, "right"), 1e-6));
  });
});
