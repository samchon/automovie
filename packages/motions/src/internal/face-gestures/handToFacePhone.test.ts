import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTouchEffector,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { handToFacePhone } from "./handToFacePhone";

/** The phone row's effector: the relaxed palm with the phone 5 % of a hand beyond it. */
const PHONE: IAutoMovieMotionHumanTouchEffector.IEffector = {
  surface: "palm",
  shape: "relaxed",
  tool: { palm: 0.05 },
};

describe("handToFacePhone", () => {
  test("adds the hand's own reach beyond the palm to the authored tool reach", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const side of ["left", "right"] as const) {
      // The hand's extension past its palm does not depend on the authored reach,
      // so the returned reach moves one for one with it.
      const bare: number = handToFacePhone(body, side, { ...PHONE, tool: undefined }).tool!.palm!;
      const phone: number = handToFacePhone(body, side, PHONE).tool!.palm!;
      const longer: number = handToFacePhone(body, side, { ...PHONE, tool: { palm: 0.5 } }).tool!.palm!;
      assert.ok(bare >= 0, side);
      assert.ok(nclose(phone - bare, 0.05), side);
      assert.ok(nclose(longer - bare, 0.5), side);
    }
  });

  test("keeps the effector's surface, shape and other tool axes", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const extended: IAutoMovieMotionHumanTouchEffector.IEffector = handToFacePhone(body, "right", {
      ...PHONE,
      tool: { palm: 0.05, fingers: 0.25 },
      curl: 10,
    });
    assert.equal(extended.surface, "palm");
    assert.equal(extended.shape, "relaxed");
    assert.equal(extended.curl, 10);
    assert.equal(extended.tool?.fingers, 0.25);
  });
});
