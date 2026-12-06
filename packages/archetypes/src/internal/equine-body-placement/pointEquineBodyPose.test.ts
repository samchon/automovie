import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
