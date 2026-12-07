import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { pointEquineBodyPose } from "./pointEquineBodyPose";

describe("pointEquineBodyPose", (): void => {
  test("turns a point and then shifts it", (): void => {
    const motion = {
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
      translation: { x: 1, y: 2, z: 3 },
    };
    assert.ok(vclose(pointEquineBodyPose(motion, { x: 1, y: 0, z: 0 }), { x: 1, y: 3, z: 3 }, 1e-12));
  });
});
