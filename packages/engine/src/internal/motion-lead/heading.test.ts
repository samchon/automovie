import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { heading } from "./heading";

describe("heading", () => {
  const about = (angle: number) => ({ x: 0, y: angle, z: 0, w: 0 });
  test("asks the axis-angle reader for the yaw taking +Z onto the direction", () => {
    assert.equal(heading({ x: 1, y: 0, z: 0 }, about).y, 90);
    assert.equal(heading({ x: 0, y: 7, z: -2 }, about).y, 180);
    assert.equal(heading({ x: -1, y: 0, z: 1 }, about).y, -45);
  });
  test("is the identity for a vertical or zero direction", () => {
    assert.deepEqual(heading({ x: 0, y: 3, z: 0 }, about), { x: 0, y: 0, z: 0, w: 1 });
  });
});
