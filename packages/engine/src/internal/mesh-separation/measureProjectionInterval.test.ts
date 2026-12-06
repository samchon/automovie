import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureProjectionInterval } from "./measureProjectionInterval";

describe("measureProjectionInterval", () => {
  test("encloses the signed projection from the origin within a few ulps", () => {
    // (3 - 1) * 0.5 + (5 - 1) * -1 = -3.
    const [low, high] = measureProjectionInterval({ x: 3, y: 5, z: 7 }, { x: 0.5, y: -1, z: 0 }, { x: 1, y: 1, z: 1 });
    assert.ok(low < -3 && high > -3 && high - low < 1e-14);
  });

  test("skips zero components, so a coordinate axis reads only its own coordinate", () => {
    const [low, high] = measureProjectionInterval({ x: 4, y: Number.MAX_VALUE, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: -Number.MAX_VALUE, z: 0 });
    assert.ok(low < 3 && high > 3 && high - low < 1e-14);
  });

  test("reads a zero direction as the zero interval", () => {
    assert.deepEqual(measureProjectionInterval({ x: 4, y: 5, z: 6 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), [0, 0]);
  });
});
