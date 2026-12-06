import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareAligned } from "./prepareAligned";
import { preparePivot } from "./preparePivot";

/** A quarter turn about +y. */
const QUARTER: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

describe("prepareAligned", () => {
  test("keeps the rotation and shifts the frame by the unrotated pivot", () => {
    const frame: IAutoMovieRigidTransform = prepareAligned({ x: 0.1, y: 0.2, z: 0.3 })(
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 1, y: 2, z: 3 },
    );
    assert.deepEqual(frame.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.ok(Math.abs(frame.position.x - 0.9) < 1e-12);
    assert.ok(Math.abs(frame.position.y - 1.8) < 1e-12);
    assert.ok(Math.abs(frame.position.z - 2.7) < 1e-12);
  });

  test("puts the rotated pivot on the world anchor", () => {
    const local: IAutoMovieVector3 = { x: 0.4, y: -0.1, z: 0.2 };
    const world: IAutoMovieVector3 = { x: -2, y: 1, z: 0.5 };
    const placed: IAutoMovieVector3 = preparePivot(local)(
      prepareAligned(local)(QUARTER, world),
    );
    assert.ok(Math.abs(placed.x - world.x) < 1e-12);
    assert.ok(Math.abs(placed.y - world.y) < 1e-12);
    assert.ok(Math.abs(placed.z - world.z) < 1e-12);
  });
});
