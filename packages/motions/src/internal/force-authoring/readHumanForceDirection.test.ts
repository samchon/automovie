import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanForceDirection } from "./readHumanForceDirection";

describe("readHumanForceDirection", () => {
  test("names the side a floor impulse pushes from, against a body facing +Z", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    for (const [impulse, toward, angle] of [
      [{ x: 0, y: 0, z: 10 }, "front", 0],
      [{ x: 10, y: 0, z: 0 }, "left", 90],
      [{ x: -10, y: 0, z: 0 }, "right", -90],
      [{ x: 0, y: 0, z: -10 }, "back", 180],
      [{ x: 4, y: 0, z: 4 }, "front", 45],
    ] as const) {
      const read = readHumanForceDirection(context, { impulse });
      assert.ok(read.success, toward);
      assert.equal(read.toward, toward);
      assert.ok(nclose(read.angle, angle), `${read.angle}`);
      assert.ok(nclose(read.size, Math.hypot(impulse.x, impulse.z)));
    }
  });

  test("measures against the body's heading: a push along +X is frontal to a body facing +X", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const read = readHumanForceDirection(motionActionContext(body, {}, { yaw: 90 }), { impulse: { x: 3, y: 1, z: 0 } });
    assert.ok(read.success);
    assert.equal(read.toward, "front");
    assert.ok(nclose(read.angle, 0));
  });

  test("fails on the impulse when it has no floor component", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const vertical: IAutoMovieVector3 = { x: 0, y: -50, z: 0 };
    const read = readHumanForceDirection(motionActionContext(body, {}), { impulse: vertical });
    assert.ok(!read.success);
    assert.equal(read.axis, "impulse");
  });
});
