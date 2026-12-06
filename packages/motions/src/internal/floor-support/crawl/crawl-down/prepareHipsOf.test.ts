import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareHipsOf } from "./prepareHipsOf";

describe("prepareHipsOf", () => {
  const upright: IAutoMovieMotionHumanPosture = { root: { x: 0, y: 1, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} };

  test("moves the hip joints' middle with the root, one for one", async () => {
    const hipsOf = prepareHipsOf(await humanFixtureBody("m-average"));
    const at: IAutoMovieVector3 = hipsOf(upright);
    const moved: IAutoMovieVector3 = hipsOf({ ...upright, root: { x: 0.4, y: 0.7, z: -1 } });
    assert.ok(AutoMovieEngineVector3.distance(AutoMovieEngineVector3.subtract(moved, at), { x: 0.4, y: -0.3, z: -1 }) <= 1e-12);
  });

  test("keeps the hip joints' middle on the body's midline, as far from the root at any heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const hipsOf = prepareHipsOf(body);
    const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(hipsOf(upright), upright.root);
    assert.ok(Math.abs(ahead.x) <= 1e-12);
    const turned: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(hipsOf({ ...upright, yaw: 75 }), upright.root);
    assert.ok(Math.abs(AutoMovieEngineVector3.length(turned) - AutoMovieEngineVector3.length(ahead)) <= 1e-12);
    assert.ok(Math.abs(turned.y - ahead.y) <= 1e-12);
  });
});
