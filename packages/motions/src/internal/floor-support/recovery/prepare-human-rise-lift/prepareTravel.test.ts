import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanRiseFoot } from "../prepareHumanRiseFoot";
import { prepareTravel } from "./prepareTravel";

describe("prepareTravel", () => {
  test("reads the ankle's displacement from its flat place as the heel rises", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const flat: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: { x: 0.1, y: 0.08, z: 0 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(20),
    };
    const travel = prepareTravel(body, "left", flat);
    const raised = prepareHumanRiseFoot(body, "left", flat);
    assert.ok(AutoMovieEngineVector3.length(travel(0)) <= 1e-9);
    for (const degrees of [10, 35])
      assert.ok(
        AutoMovieEngineVector3.distance(
          AutoMovieEngineVector3.add(flat.ankle, travel(degrees)),
          raised(degrees).ankle,
        ) <= 1e-12,
        `${degrees}`,
      );
  });
});
