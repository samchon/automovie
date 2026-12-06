import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { toPhysicalIcpControllerMotion } from "./toPhysicalIcpControllerMotion";

describe("toPhysicalIcpControllerMotion", () => {
  test("is the identity at rest", () => {
    assert.deepEqual(toPhysicalIcpControllerMotion(undefined), [[1, 0], [0, 1]]);
  });

  test("rotates the rate onto the motion frame's x axis", () => {
    const r = toPhysicalIcpControllerMotion({ x: { x: 0.6, y: 0.8 }, y: { x: -0.8, y: 0.6 } });
    const v = { x: 3, y: 4 };
    const along = r[0]![0]! * v.x + r[0]![1]! * v.y;
    const across = r[1]![0]! * v.x + r[1]![1]! * v.y;
    assert.ok(Math.abs(along - 5) < 1e-12 && Math.abs(across) < 1e-12);
  });
});
