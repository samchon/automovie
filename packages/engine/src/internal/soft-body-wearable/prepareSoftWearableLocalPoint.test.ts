import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftWearableLocalPoint } from "./prepareSoftWearableLocalPoint";

test("rotates the local offset and translates it to the placement", () => {
  const point = prepareSoftWearableLocalPoint({ x: 1, y: 2, z: 0 });
  // A half turn about z maps (1, 2, 0) to (-1, -2, 0).
  assert.deepEqual(
    point({ x: 10, y: 0, z: 5 }, { x: 0, y: 0, z: 1, w: 0 }),
    { x: 9, y: -2, z: 5 },
  );
  assert.deepEqual(
    point({ x: 10, y: 0, z: 5 }, { x: 0, y: 0, z: 0, w: 1 }),
    { x: 11, y: 2, z: 5 },
  );
});

test("refuses a placement rotation that is not unit length", () => {
  const point = prepareSoftWearableLocalPoint({ x: 1, y: 0, z: 0 });
  assert.throws(
    () => point({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 2 }),
    { message: "moving subject rotation must be unit length" },
  );
});
