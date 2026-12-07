import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareWalkReachStanceEnd } from "./prepareWalkReachStanceEnd";

describe("prepareWalkReachStanceEnd", () => {
  test("places the ball ahead of the heel below the ankle and keeps the pivoted sole end fixed at contact", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const contact: IAutoMovieVector3 = { x: 0.3, y: 0.05, z: -0.4 };
    const identityFoot: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };

    for (const side of ["left", "right"] as const) {
      const heel = prepareWalkReachStanceEnd(body, side, "heel");
      const mtp = prepareWalkReachStanceEnd(body, side, "mtp");

      assert.ok(heel.offset.y < 0);
      assert.ok(mtp.offset.y < 0);
      assert.ok(mtp.offset.z > heel.offset.z);
      assert.ok(vclose(heel.point()(identityFoot), heel.offset, 1e-12));
      assert.ok(vclose(mtp.point()(identityFoot), mtp.offset, 1e-12));

      for (const end of [heel, mtp]) {
        const readPoint = end.point(10);
        const pivotAt = end.pivot(contact, 35, 10, 5);
        for (const pitch of [-15, 0, 25]) {
          const placed = pivotAt(pitch);
          assert.ok(vclose(readPoint(placed), contact, 1e-12));
        }
      }
    }
  });
});
