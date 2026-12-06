import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { triangleAreaXZ } from "./triangleAreaXZ";

describe("triangleAreaXZ", () => {
  test("is twice the horizontal area, positive turning from +X toward +Z", () => {
    const a = { x: 1, y: 7, z: 1 };
    // A 3 by 4 right triangle has area 6; heights are ignored.
    assert.equal(triangleAreaXZ(a, { x: 4, y: -2, z: 1 }, { x: 1, y: 0, z: 5 }), 12);
    assert.equal(triangleAreaXZ(a, { x: 1, y: 0, z: 5 }, { x: 4, y: -2, z: 1 }), -12);
  });

  test("is zero for collinear corners", () => {
    assert.equal(
      triangleAreaXZ({ x: 0, y: 0, z: 0 }, { x: 1, y: 3, z: 2 }, { x: 3, y: -1, z: 6 }),
      0,
    );
  });
});
