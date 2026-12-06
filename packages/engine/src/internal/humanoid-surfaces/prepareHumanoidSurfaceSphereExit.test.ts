import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanoidSurfaceSphereExit } from "./prepareHumanoidSurfaceSphereExit";

// A sphere of radius 2 about (1, 2, 3), probed along +x.
const exit = prepareHumanoidSurfaceSphereExit({ x: 1, y: 2, z: 3 }, 2);
const ALONG = { x: 1, y: 0, z: 0 };

describe("prepareHumanoidSurfaceSphereExit", () => {
  test("measures the far crossing from inside the sphere", () => {
    assert.equal(exit({ x: 1, y: 2, z: 3 }, ALONG), 2);
    // From (2, 2, 3) the far crossing is at x = 3, one unit ahead.
    assert.equal(exit({ x: 2, y: 2, z: 3 }, ALONG), 1);
  });

  test("measures the far crossing from a point in front of the sphere", () => {
    // From x = -4 the line enters at x = -1 and leaves at x = 3, seven units ahead.
    assert.equal(exit({ x: -4, y: 2, z: 3 }, ALONG), 7);
  });

  test("grazes a tangent line at the closest point", () => {
    assert.equal(exit({ x: 1, y: 4, z: 3 }, ALONG), 0);
  });

  test("refuses a line that misses the sphere", () => {
    assert.equal(exit({ x: 1, y: 7, z: 3 }, ALONG), -Infinity);
  });
});
