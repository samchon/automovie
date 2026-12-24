import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { prepareFormationSlotRotation } from "./prepareFormationSlotRotation";

const SLOPE: number = (20 * Math.PI) / 180;

/** Ground that climbs 20 degrees along +X, for x from 0 through 10. */
const HILL: IAutoMovieWorldSurface = {
  id: "hill",
  polygon: [{ x: 0, z: -5 }, { x: 10, z: -5 }, { x: 10, z: 5 }, { x: 0, z: 5 }],
  height: { kind: "plane", originHeight: 0, slopeX: Math.tan(SLOPE), slopeZ: 0 },
  walkable: true,
};

function near(actual: IAutoMovieVector3, x: number, y: number, z: number): boolean {
  return Math.hypot(actual.x - x, actual.y - y, actual.z - z) < 1e-6;
}

describe("prepareFormationSlotRotation", (): void => {
  test("sets a car square to a slope of 20 degrees and keeps it heading uphill", (): void => {
    const rotation: IAutoMovieQuaternion = prepareFormationSlotRotation({
      facingDeg: 90,
      lean: 1,
      ground: [HILL],
    })({ x: 3, z: 0 });
    const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
    const front: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
    assert.ok(near(up, -Math.sin(SLOPE), Math.cos(SLOPE), 0), JSON.stringify(up));
    assert.ok(near(front, Math.cos(SLOPE), Math.sin(SLOPE), 0), JSON.stringify(front));
  });

  test("leaves a member upright without a lean, over no ground and on none", (): void => {
    const upright: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    for (const [formation, x] of [
      [{ facingDeg: 90, ground: [HILL] }, 3],
      [{ facingDeg: 90, lean: 1, ground: [HILL] }, 20],
      [{ facingDeg: 90, lean: 1 }, 3],
    ] as const) {
      const { y, w, ...level }: IAutoMovieQuaternion = prepareFormationSlotRotation(formation)({ x, z: 0 });
      assert.deepEqual(level, { x: 0, z: 0 });
      assert.ok(Math.abs(y - upright.y) < 1e-14 && Math.abs(w - upright.w) < 1e-14);
    }
  });
});
