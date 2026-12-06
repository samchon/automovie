import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkFloorHull } from "./walkFloorHull";

describe("walkFloorHull", () => {
  test("walks a sorted square counter-clockwise from its lowest left corner", () => {
    const sorted = [{ x: 0.5, y: 0 }, { x: 0.5, y: 1 }, { x: 1, y: 0 }, { x: 1, y: 1 }];
    const hull = walkFloorHull(sorted);
    assert.deepEqual(hull, [{ x: 0.5, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0.5, y: 1 }]);
    assert.equal(hull[0], sorted[0]);
  });

  test("drops an interior point and a collinear edge point", () => {
    const sorted = [{ x: 0, y: 0 }, { x: 0, y: 2 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 0 }, { x: 2, y: 2 }];
    assert.deepEqual(walkFloorHull(sorted), [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }]);
  });
});
