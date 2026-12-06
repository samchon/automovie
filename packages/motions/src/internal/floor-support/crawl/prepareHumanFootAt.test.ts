import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootAt } from "./prepareHumanFootAt";

describe("prepareHumanFootAt", () => {
  function near(a: IAutoMovieVector3, b: IAutoMovieVector3, label: string): void {
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-12, label);
  }

  test("carries the foot rigidly with its pivot: moving the pivot moves the ankle the same and keeps the turn", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const place = prepareHumanFootAt(body, "left", "mtp")(30, -20, 15);
    const a = place({ x: 0, y: 0, z: 0 });
    const b = place({ x: 0.3, y: 0.1, z: -0.2 });
    near(b.ankle, { x: a.ankle.x + 0.3, y: a.ankle.y + 0.1, z: a.ankle.z - 0.2 }, "ankle");
    assert.deepEqual(b.rotation, a.rotation);
  });

  test("turns the ankle about the pivot with the heading, a quarter turn carrying +z to +x", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const at: IAutoMovieVector3 = { x: 0.2, y: 0, z: 0.4 };
    const ahead = prepareHumanFootAt(body, "right", "heel")(0, 0)(at).ankle;
    const turned = prepareHumanFootAt(body, "right", "heel")(90, 0)(at).ankle;
    near(
      { x: turned.x - at.x, y: turned.y - at.y, z: turned.z - at.z },
      { x: ahead.z - at.z, y: ahead.y - at.y, z: -(ahead.x - at.x) },
      "quarter",
    );
  });

  test("gives each placement its own rotation, a unit quaternion", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const place = prepareHumanFootAt(body, "left", "ball")(10, 30);
    const a = place({ x: 0, y: 0, z: 0 });
    const b = place({ x: 0, y: 0, z: 0 });
    assert.notEqual(a.rotation, b.rotation);
    const { x, y, z, w } = a.rotation;
    assert.ok(Math.abs(Math.hypot(x, y, z, w) - 1) <= 1e-12);
  });
});
