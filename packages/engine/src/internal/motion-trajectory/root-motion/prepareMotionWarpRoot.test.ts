import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionWarpRoot } from "./prepareMotionWarpRoot";

const ROOT: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 2, y: 2, z: 2 },
};

describe("prepareMotionWarpRoot", () => {
  test("holds both ends and applies half the displacement halfway through", (): void => {
    const warp = prepareMotionWarpRoot({
      translation: { x: 4, y: -2, z: 2 },
      yaw: 90,
      start: 9,
      end: 11,
    });

    assert.deepEqual(warp(ROOT, 8), ROOT);
    const middle: IAutoMovieTransform = warp(ROOT, 10);
    assert.deepEqual(middle.translation, { x: 2, y: -1, z: 1 });
    assert.ok(Math.abs(middle.rotation.y - Math.sin(Math.PI / 8)) < 1e-12);
    assert.ok(Math.abs(middle.rotation.w - Math.cos(Math.PI / 8)) < 1e-12);
    assert.equal(middle.scale, ROOT.scale);
    assert.deepEqual(warp(ROOT, 12).translation, { x: 4, y: -2, z: 2 });
  });

  test("refuses a reversed warp window when the prepared reader is called", (): void => {
    const warp = prepareMotionWarpRoot({
      translation: { x: 0, y: 0, z: 0 },
      yaw: 0,
      start: 10,
      end: 9,
    });

    assert.throws(() => warp(ROOT, 10), /A root warp window moves forward/);
  });
});
