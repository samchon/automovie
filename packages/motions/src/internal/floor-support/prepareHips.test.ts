import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHips } from "./prepareHips";

describe("prepareHips", () => {
  test("adds the hips' rest place to the root with no heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
    const hips: IAutoMovieVector3 = prepareHips(body)({
      root: { x: 1, y: -0.2, z: 3 },
      yaw: 0,
      pitch: 0,
      roll: 0,
    });
    assert.ok(Math.abs(hips.x - 1 - rest.x) < 1e-12);
    assert.ok(Math.abs(hips.y + 0.2 - rest.y) < 1e-12);
    assert.ok(Math.abs(hips.z - 3 - rest.z) < 1e-12);
  });

  test("turns the rest place with the heading, keeping its distance from the root", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
    const root: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const [yaw, pitch, roll] of [
      [90, 0, 0],
      [0, 90, 0],
      [-35, 20, 70],
    ] as const) {
      const hips: IAutoMovieVector3 = prepareHips(body)({ root, yaw, pitch, roll });
      assert.ok(
        Math.abs(Math.hypot(hips.x, hips.y, hips.z) - Math.hypot(rest.x, rest.y, rest.z)) < 1e-12,
      );
    }
    // A yaw alone keeps the height.
    assert.ok(Math.abs(prepareHips(body)({ root, yaw: 75, pitch: 0, roll: 0 }).y - rest.y) < 1e-12);
  });
});
