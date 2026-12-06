import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertSoftWearableQuaternion } from "./assertSoftWearableQuaternion";

test("admits a unit rotation within a squared error of 1e-6", () => {
  assertSoftWearableQuaternion({ x: 0, y: 0, z: 0, w: 1 }, "rotation");
  assertSoftWearableQuaternion({ x: 0.6, y: 0, z: 0, w: -0.8 }, "rotation");
  assertSoftWearableQuaternion({ x: 0, y: 0, z: 0, w: 1.0000004 }, "rotation");
});

test("refuses a rotation whose squared length strays further", () => {
  assert.throws(
    () => assertSoftWearableQuaternion({ x: 0, y: 0, z: 0, w: 1.000001 }, "hand"),
    { message: "hand must be unit length" },
  );
  assert.throws(
    () => assertSoftWearableQuaternion({ x: 0, y: 0, z: 0, w: 0 }, "hand"),
    { message: "hand must be unit length" },
  );
});
