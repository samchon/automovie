import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareAnkleMid } from "./prepareAnkleMid";

describe("prepareAnkleMid", () => {
  const posture = (
    root: IAutoMovieVector3,
    yaw: number = 0,
  ): IAutoMovieMotionHumanPosture => ({ root, yaw, pitch: 0, roll: 0, joints: {}, limbs: {} });

  test("lies on the midline of a symmetric body, below its hips", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const mid: IAutoMovieVector3 = prepareAnkleMid(body)(posture({ x: 0, y: 0, z: 0 }));
    // A symmetric neutral stance at root = 0 puts the ankles mirror-wise about x = 0, above y = 0 and below hipHeight.
    assert.ok(Math.abs(mid.x) < 1e-9);
    assert.ok(mid.y > 0 && mid.y < body.measure.hipHeight);
  });

  test("moves one for one with the root and turns with the yaw about it", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const mid = prepareAnkleMid(body);
    const a: IAutoMovieVector3 = mid(posture({ x: 0, y: 0.9, z: 0 }));
    const b: IAutoMovieVector3 = mid(posture({ x: 1.5, y: 1, z: -2 }));
    assert.ok(Math.abs(b.x - a.x - 1.5) < 1e-9);
    assert.ok(Math.abs(b.y - a.y - 0.1) < 1e-9);
    assert.ok(Math.abs(b.z - a.z + 2) < 1e-9);
    const turned: IAutoMovieVector3 = mid(posture({ x: 0, y: 0.9, z: 0 }, 90));
    assert.ok(Math.abs(turned.y - a.y) < 1e-9);
    assert.ok(Math.abs(Math.hypot(turned.x, turned.z) - Math.hypot(a.x, a.z)) < 1e-9);
  });
});
