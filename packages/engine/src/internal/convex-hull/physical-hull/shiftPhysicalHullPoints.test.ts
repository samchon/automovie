import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { shiftPhysicalHullPoints } from "./shiftPhysicalHullPoints";

describe("shiftPhysicalHullPoints", () => {
  test("subtracts the offset from each point into fresh records", () => {
    const points = [
      { x: 1, y: 2, z: 3 },
      { x: 10, y: 20, z: 30 },
    ];
    const moved = shiftPhysicalHullPoints(points, { x: 1, y: -2, z: 0.5 });
    assert.deepEqual(moved, [
      { x: 0, y: 4, z: 2.5 },
      { x: 9, y: 22, z: 29.5 },
    ]);
    assert.notEqual(moved[1], points[1]);
    assert.deepEqual(points[1], { x: 10, y: 20, z: 30 });
  });

  test("returns no points for none", () => {
    assert.deepEqual(shiftPhysicalHullPoints([], { x: 1, y: 1, z: 1 }), []);
  });
});
