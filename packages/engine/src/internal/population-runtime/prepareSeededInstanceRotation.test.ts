import type { IAutoMovieInstanceSetPlacement, IAutoMovieInstanceVariation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSeededInstanceRotation } from "./prepareSeededInstanceRotation";

// A uniform unit scale with no palette or traits, so only the rotation range varies.
function placement(rotation: Pick<IAutoMovieInstanceVariation, "rotationDeg">): IAutoMovieInstanceSetPlacement {
  const variation: IAutoMovieInstanceVariation = { scale: { min: 1, max: 1 }, palette: [], traits: [], ...rotation };
  return { seed: 9, variation } as IAutoMovieInstanceSetPlacement;
}

describe("prepareSeededInstanceRotation", () => {
  test("leaves every slot unrotated without a rotation range", () => {
    const rotate = prepareSeededInstanceRotation(placement({}));
    assert.deepEqual(rotate(0), { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(rotate(41), { x: 0, y: 0, z: 0, w: 1 });
  });

  test("turns by a fixed yaw when the range is a single value", () => {
    const rotate = prepareSeededInstanceRotation(
      placement({ rotationDeg: { x: { min: 0, max: 0 }, y: { min: 60, max: 60 }, z: { min: 0, max: 0 } } }),
    );
    // A yaw of 60 degrees is (0, sin 30°, 0, cos 30°).
    for (const slot of [0, 7]) {
      const q = rotate(slot);
      assert.ok(Math.abs(q.y - 0.5) < 1e-15 && Math.abs(q.w - Math.sqrt(3) / 2) < 1e-15, JSON.stringify(q));
    }
  });

  test("varies slots within the range, repeatably", () => {
    const rotate = prepareSeededInstanceRotation(
      placement({ rotationDeg: { x: { min: 0, max: 0 }, y: { min: -90, max: 90 }, z: { min: 0, max: 0 } } }),
    );
    const yaws = [0, 1, 2, 3].map((slot) => (2 * Math.atan2(rotate(slot).y, rotate(slot).w) * 180) / Math.PI);
    for (const yaw of yaws) assert.ok(yaw >= -90 - 1e-9 && yaw <= 90 + 1e-9, `${yaw}`);
    assert.ok(new Set(yaws).size > 1);
    assert.deepEqual(rotate(2), rotate(2));
  });
});
