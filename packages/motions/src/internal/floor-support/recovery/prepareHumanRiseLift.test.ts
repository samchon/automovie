import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanRise, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanRiseFoot } from "./prepareHumanRiseFoot";
import { prepareHumanRiseLift } from "./prepareHumanRiseLift";

describe("prepareHumanRiseLift", () => {
  const heading = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const stance: IAutoMovieMotionHumanRise.Stance = {
    left: { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: heading(0) },
    right: { ankle: { x: -0.1, y: 0.08, z: 0 }, rotation: heading(-10) },
  };

  test("raises the root by the mean of the two ankles' travel", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const lift: IAutoMovieVector3 = prepareHumanRiseLift(body, stance)(35);
    const left: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(prepareHumanRiseFoot(body, "left", stance.left)(35).ankle, stance.left.ankle);
    const right: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(prepareHumanRiseFoot(body, "right", stance.right)(35).ankle, stance.right.ankle);
    const mean: IAutoMovieVector3 = AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(left, right), 0.5);
    assert.ok(AutoMovieEngineVector3.distance(lift, mean) <= 1e-9);
    // A 35-degree heel raise lifts the ankle by centimetres, not millimetres.
    assert.ok(lift.y > 0.03, `${lift.y}`);
  });

  test("lifts nothing at no raise", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    assert.ok(AutoMovieEngineVector3.length(prepareHumanRiseLift(body, stance)(0)) <= 1e-9);
  });
});
