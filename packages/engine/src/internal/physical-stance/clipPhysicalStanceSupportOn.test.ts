import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clipPhysicalStanceSupportOn } from "./clipPhysicalStanceSupportOn";

describe("clipPhysicalStanceSupportOn", () => {
  const square = [
    { x: 0, y: 0.3, z: 0 },
    { x: 2, y: 0.3, z: 0 },
    { x: 2, y: 0.3, z: 2 },
    { x: 0, y: 0.3, z: 2 },
  ];
  const keep = (points: readonly { x: number; y: number; z: number }[]) => [...points];

  test("keeps the half-plane on the normal's side with its edge crossings", () => {
    assert.deepEqual(clipPhysicalStanceSupportOn(keep, square, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), [
      { x: 1, y: 0.3, z: 0 },
      { x: 2, y: 0.3, z: 0 },
      { x: 2, y: 0.3, z: 2 },
      { x: 1, y: 0.3, z: 2 },
    ]);
  });

  test("keeps all or nothing for a plane outside the polygon", () => {
    assert.deepEqual(clipPhysicalStanceSupportOn(keep, square, { x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), square);
    assert.deepEqual(clipPhysicalStanceSupportOn(keep, square, { x: 3, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), []);
  });

  test("passes the kept points through the hull reader", () => {
    const hull = clipPhysicalStanceSupportOn((points) => points.slice(0, 1), square, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 1 });
    assert.deepEqual(hull, [{ x: 2, y: 0.3, z: 1 }]);
  });
});
