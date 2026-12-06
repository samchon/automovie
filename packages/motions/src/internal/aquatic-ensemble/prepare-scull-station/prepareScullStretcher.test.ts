import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareScullStretcher } from "./prepareScullStretcher";

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.distance(a, b) < 1e-12;
}

describe("prepareScullStretcher", () => {
  test("places the ankle so the turned sole ball lands on the stretcher point", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30);
    const point: IAutoMovieVector3 = { x: 0.2, y: 0.25, z: 1.1 };
    for (const side of ["left", "right"] as const) {
      const placed = prepareScullStretcher(body, side)(point, turn);
      // Inverse: the ankle plus the rotated contact offset returns the stretcher point.
      assert.ok(near(AutoMovieEngineVector3.add(placed.ankle, AutoMovieEngineQuaternion.rotateVector(placed.rotation, placed.contact)), point), side);
    }
  });

  test("turns the foot a quarter about +Y from the hull, so its forward axis runs along the stretcher's +X", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const placed = prepareScullStretcher(body, "left")({ x: 0, y: 0, z: 0 }, AutoMovieEngineQuaternion.identity());
    assert.ok(near(AutoMovieEngineQuaternion.rotateVector(placed.rotation, { x: 0, y: 0, z: 1 }), { x: 1, y: 0, z: 0 }));
  });
});
