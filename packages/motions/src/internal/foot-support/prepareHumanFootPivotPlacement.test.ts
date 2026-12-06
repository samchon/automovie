import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { prepareHumanFootPivotPlacement } from "./prepareHumanFootPivotPlacement";

const ANCHOR: IAutoMovieVector3 = { x: 1, y: 0, z: 2 };

describe("prepareHumanFootPivotPlacement", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pivot = prepareHumanFootPivotPlacement(body, "left", { type: "socket", socket: "ball" });
  const heel = prepareHumanFootPoint(body, "left", "heel")();

  test("turns the foot rigidly about its ball: the ball stays and the heel rises on its circle", () => {
    const flat: IAutoMovieMotionHumanFoot.IPlacement = pivot(ANCHOR, 0, 0);
    const rocked: IAutoMovieMotionHumanFoot.IPlacement = pivot(ANCHOR, 0, -20);
    assert.ok(vclose(prepareHumanFootPoint(body, "left", "ball")()(rocked), ANCHOR, 1e-9));
    const before: IAutoMovieVector3 = heel(flat);
    const after: IAutoMovieVector3 = heel(rocked);
    assert.ok(after.y > before.y);
    assert.ok(
      nclose(
        Math.hypot(before.y - ANCHOR.y, before.z - ANCHOR.z),
        Math.hypot(after.y - ANCHOR.y, after.z - ANCHOR.z),
        1e-9,
      ),
    );
  });

  test("puts a rest-frame point where asked: the ankle is the point less its turned offset", () => {
    const local: IAutoMovieVector3 = { x: 0.02, y: -0.07, z: 0.1 };
    const at: IAutoMovieVector3 = { x: 0.1, y: 0, z: 0.3 };
    const about: IAutoMovieMotionHumanFoot.IPlacement = prepareHumanFootPivotPlacement(body, "left", {
      type: "offset",
      offset: local,
    })(at, 10, 5);
    assert.ok(
      vclose(
        about.ankle,
        AutoMovieEngineVector3.subtract(at, AutoMovieEngineQuaternion.rotateVector(about.rotation, local)),
        1e-9,
      ),
    );
  });
});
