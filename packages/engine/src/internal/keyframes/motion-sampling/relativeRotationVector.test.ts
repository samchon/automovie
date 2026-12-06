import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { relativeRotationVector } from "./relativeRotationVector";

const HALF: number = Math.SQRT1_2;

describe("relativeRotationVector", () => {
  test("is the rotation vector of the turn from one orientation to the next", () => {
    // From a quarter turn about +Y to a half turn about +Y is another quarter.
    const turn = relativeRotationVector({ x: 0, y: HALF, z: 0, w: HALF }, { x: 0, y: 1, z: 0, w: 0 });
    assert.ok(Math.abs(turn.x) <= 1e-12 && Math.abs(turn.z) <= 1e-12);
    assert.ok(Math.abs(turn.y - Math.PI / 2) <= 1e-12);
    const none = relativeRotationVector({ x: 0, y: HALF, z: 0, w: HALF }, { x: 0, y: HALF, z: 0, w: HALF });
    assert.ok(Math.hypot(none.x, none.y, none.z) <= 1e-12);
  });
});
