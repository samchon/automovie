import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { angle } from "./angle";

const ABOUT_Y = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const ABOUT_TILTED = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 2, z: -2 });

describe("angle", () => {
  test("reads the turn between two rotations about one axis", () => {
    for (const [from, to] of [
      [0, 90],
      [30, 75],
      [-40, 100],
    ] as const)
      assert.ok(Math.abs(angle(ABOUT_Y(from), ABOUT_Y(to)) - (to - from)) < 1e-9);
  });

  test("reads the shorter way round, so a turn past half a revolution reads as its complement", () => {
    assert.ok(Math.abs(angle(ABOUT_Y(0), ABOUT_Y(270)) - 90) < 1e-9);
    assert.ok(Math.abs(angle(ABOUT_Y(0), ABOUT_Y(180)) - 180) < 1e-6);
  });

  test("reads a quaternion and its opposite as one rotation", () => {
    const q = ABOUT_TILTED(50);
    assert.ok(angle(q, { x: -q.x, y: -q.y, z: -q.z, w: -q.w }) < 1e-6);
  });

  test("reads zero, not a non-number, where rounding puts a unit dot above one", () => {
    const q = { x: 0.1544222743875732, y: 0.2058963658500976, z: 0, w: 0.9663128104825538 };
    assert.ok(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w > 1);
    assert.equal(angle(q, q), 0);
  });

  test("is symmetric and invariant under a common rotation", () => {
    const a = ABOUT_TILTED(20);
    const b = ABOUT_Y(65);
    const r = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0.3, y: -1, z: 0.4 })(110);
    assert.ok(Math.abs(angle(a, b) - angle(b, a)) < 1e-12);
    assert.ok(
      Math.abs(
        angle(AutoMovieEngineQuaternion.multiply(r, a), AutoMovieEngineQuaternion.multiply(r, b)) - angle(a, b),
      ) < 1e-9,
    );
  });
});
