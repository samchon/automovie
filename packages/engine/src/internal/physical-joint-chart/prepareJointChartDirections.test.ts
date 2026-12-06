import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJointChartDirections } from "./prepareJointChartDirections";

describe("prepareJointChartDirections", () => {
  const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean =>
    Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-12;

  test("reads each axis in the frame the earlier turns leave", () => {
    const directions = prepareJointChartDirections(["x", "y", "z"])([Math.PI / 2, Math.PI / 2, 0.7]);
    assert.ok(near(directions[0]!, { x: 1, y: 0, z: 0 }));
    // After a quarter turn about x, y points along z.
    assert.ok(near(directions[1]!, { x: 0, y: 0, z: 1 }));
    // After a further quarter turn about that axis, z points along x.
    assert.ok(near(directions[2]!, { x: 1, y: 0, z: 0 }));
  });

  test("reads the fixed axes at rest", () => {
    const directions = prepareJointChartDirections(["z", "x", "y"])([0, 0, 0]);
    assert.ok(near(directions[0]!, { x: 0, y: 0, z: 1 }));
    assert.ok(near(directions[1]!, { x: 1, y: 0, z: 0 }));
    assert.ok(near(directions[2]!, { x: 0, y: 1, z: 0 }));
  });
});
