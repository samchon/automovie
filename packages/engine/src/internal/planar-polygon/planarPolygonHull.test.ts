import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planarPolygonHull } from "./planarPolygonHull";

describe("planarPolygonHull", () => {
  test("drops duplicates and edge points and runs clockwise", () => {
    const points = [{ x: 2, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 0 }];
    assert.deepEqual(planarPolygonHull(points), [{ x: 0, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 0 }, { x: 0, y: 0 }]);
  });

  test("drops a point within the polygon tolerance of an earlier one", () => {
    const points = [{ x: 0, y: 0 }, { x: 5e-8, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
    assert.deepEqual(planarPolygonHull(points), [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 0 }]);
  });

  test("keeps the first two unique points of a collinear set", () => {
    assert.deepEqual(planarPolygonHull([{ x: 2, y: 2 }, { x: 0, y: 0 }, { x: 1, y: 1 }]), [{ x: 0, y: 0 }, { x: 1, y: 1 }]);
  });

  test("copies up to two points", () => {
    const input = [{ x: 3, y: 1 }, { x: 1, y: 1 }];
    const hull = planarPolygonHull(input);
    assert.deepEqual(hull, [{ x: 1, y: 1 }, { x: 3, y: 1 }]);
    assert.ok(hull.every((p) => !input.includes(p)));
    assert.deepEqual(planarPolygonHull([]), []);
  });
});
