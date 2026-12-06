import type { IAutoMovieMotionHumanGraspUse } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { handToFaceDrinkable } from "./handToFaceDrinkable";

describe("handToFaceDrinkable", () => {
  test("matches a use that brings the working point to the mouth, by name or region", () => {
    assert.equal(handToFaceDrinkable(use("mouth"), "mouth"), true);
    assert.equal(handToFaceDrinkable(use({ type: "region", region: "mouth" }), "mouth"), true);
  });

  test("misses another region, a use held ahead and no use", () => {
    assert.equal(handToFaceDrinkable(use("mouth"), "earRight"), false);
    assert.equal(handToFaceDrinkable(use("ahead"), "mouth"), false);
    assert.equal(handToFaceDrinkable(use(undefined), "mouth"), false);
    assert.equal(handToFaceDrinkable(undefined, "mouth"), false);
  });
});

function use(
  at: IAutoMovieMotionHumanGraspUse.PlaceInput | undefined,
): IAutoMovieMotionHumanGraspUse.IUse {
  return { tip: "rim", line: "square", ...(at === undefined ? {} : { at }) };
}
