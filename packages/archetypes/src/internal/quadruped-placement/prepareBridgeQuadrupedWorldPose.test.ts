import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBridgeQuadrupedWorldPose } from "./prepareBridgeQuadrupedWorldPose";

const FROM: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
// A half turn about +Y, 4 m along +X.
const TO: IAutoMovieTransform = {
  translation: { x: 4, y: 0, z: 0 },
  rotation: { x: 0, y: 1, z: 0, w: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("prepareBridgeQuadrupedWorldPose", (): void => {
  const bridge = prepareBridgeQuadrupedWorldPose();

  test("starts at the placement the cut leaves and ends at the one it reaches", (): void => {
    const start = bridge(FROM, TO, 0);
    near(start.translation.x, 0);
    near(Math.abs(start.rotation.w), 1);
    const end = bridge(FROM, TO, 1);
    near(end.translation.x, 4);
    near(Math.abs(end.rotation.y), 1);
  });

  test("clamps the share outside the cut", (): void => {
    near(bridge(FROM, TO, -3).translation.x, 0);
    near(bridge(FROM, TO, 7).translation.x, 4);
  });

  test("eases by minimum jerk: halfway at half the cut, slower near the ends", (): void => {
    const half = bridge(FROM, TO, 0.5);
    near(half.translation.x, 2);
    // A quarter of the way through a half turn about +Y.
    near(Math.abs(half.rotation.y), Math.SQRT1_2);
    near(Math.abs(half.rotation.w), Math.SQRT1_2);
    // 10s^3 - 15s^4 + 6s^5 at s = 0.25 is 0.103515625.
    near(bridge(FROM, TO, 0.25).translation.x, 4 * 0.103515625);
  });

  test("carries the reached placement's scale", (): void => {
    const scaled = bridge(FROM, { ...TO, scale: { x: 2, y: 2, z: 2 } }, 0.1);
    assert.deepEqual(scaled.scale, { x: 2, y: 2, z: 2 });
  });
});
