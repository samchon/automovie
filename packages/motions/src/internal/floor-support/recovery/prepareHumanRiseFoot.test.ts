import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot, IAutoMovieMotionHumanRise } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { footAttitude } from "../../foot/footAttitude";
import { prepareHumanRiseFoot } from "./prepareHumanRiseFoot";

describe("prepareHumanRiseFoot", () => {
  // The average man standing flat, feet 0.2 m apart facing +Z, the right one
  // turned out 10 degrees.
  const heading = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const stance: IAutoMovieMotionHumanRise.Stance = {
    left: { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: heading(0) },
    right: { ankle: { x: -0.1, y: 0.08, z: 0 }, rotation: heading(-10) },
  };

  test("raises the heel about the toes' joint, which stays put, keeping the heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [side, turn] of [["left", 0], ["right", -10]] as const) {
      const raised: IAutoMovieMotionHumanFoot.IPlacement = prepareHumanRiseFoot(body, side, stance[side])(35);
      const mtp = prepareHumanFootPoint(body, side, "mtp")();
      assert.ok(AutoMovieEngineVector3.distance(mtp(raised), mtp(stance[side])) <= 1e-9, side);
      const attitude = footAttitude(raised.rotation);
      assert.ok(Math.abs(attitude.pitch + 35) <= 1e-6, side);
      assert.ok(Math.abs(attitude.heading - turn) <= 1e-6, side);
      assert.ok(raised.ankle.y > stance[side].ankle.y, side);
    }
  });

  test("leaves the flat foot unmoved at no raise", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const flat: IAutoMovieMotionHumanFoot.IPlacement = prepareHumanRiseFoot(body, "right", stance.right)(0);
    assert.ok(AutoMovieEngineVector3.distance(flat.ankle, stance.right.ankle) <= 1e-9);
  });
});
