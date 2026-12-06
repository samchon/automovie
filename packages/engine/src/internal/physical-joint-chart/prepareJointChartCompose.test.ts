import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJointChartCompose } from "./prepareJointChartCompose";

describe("prepareJointChartCompose", () => {
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-12;

  test("composes no turn as the identity", () => {
    assert.deepEqual(prepareJointChartCompose(["x", "y", "z"])([0, 0, 0]), { x: 0, y: 0, z: 0, w: 1 });
  });

  test("composes a single axis's turn about that axis", () => {
    const q = prepareJointChartCompose(["z", "x", "y"])([Math.PI / 2, 0, 0]);
    assert.ok(near(q.z, Math.SQRT1_2) && near(q.w, Math.SQRT1_2) && near(q.x, 0) && near(q.y, 0));
  });

  test("applies the turns in order, each about the turned frame", () => {
    // A quarter turn about x then one about y: x, then the turned y (old z).
    const q = prepareJointChartCompose(["x", "y", "z"])([Math.PI / 2, Math.PI / 2, 0]);
    assert.ok(near(q.x, 0.5) && near(q.y, 0.5) && near(q.z, 0.5) && near(q.w, 0.5));
  });
});
