import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { toward } from "./toward";

describe("toward", () => {
  test("reads the heading about +Y with 0 along +Z and 90 along +X", () => {
    const o = { x: 0, y: 0, z: 0 };
    assert.equal(toward(o, { x: 0, y: 5, z: 2 }, 7), 0);
    assert.equal(toward(o, { x: 3, y: 0, z: 0 }, 7), 90);
    assert.equal(toward(o, { x: -3, y: 0, z: 0 }, 7), -90);
    assert.equal(toward(o, { x: 0, y: 0, z: -1 }, 7), 180);
    assert.equal(toward({ x: 1, y: 0, z: 1 }, { x: 2, y: 0, z: 2 }, 7), 45);
  });
  test("returns the fallback when both points share a vertical", () => {
    assert.equal(toward({ x: 1, y: 0, z: 2 }, { x: 1, y: 9, z: 2 }, -33), -33);
  });
});
