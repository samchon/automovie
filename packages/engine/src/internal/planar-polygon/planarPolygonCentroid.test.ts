import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planarPolygonCentroid } from "./planarPolygonCentroid";

describe("planarPolygonCentroid", () => {
  test("finds a trapezoid's area centroid", () => {
    // x by symmetry; y = h (b + 2 t) / (3 (b + t)) = (4 + 4) / 18 for bases b = 4, t = 2.
    const centre = planarPolygonCentroid([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 3, y: 1 }, { x: 4, y: 0 }]);
    assert.equal(centre.x, 2);
    assert.ok(Math.abs(centre.y - 4 / 9) <= 1e-15);
  });

  test("averages one or two vertices and is NaN for none", () => {
    assert.deepEqual(planarPolygonCentroid([{ x: 1, y: 2 }]), { x: 1, y: 2 });
    assert.deepEqual(planarPolygonCentroid([{ x: 0, y: 0 }, { x: 2, y: 4 }]), { x: 1, y: 2 });
    const none = planarPolygonCentroid([]);
    assert.ok(Number.isNaN(none.x) && Number.isNaN(none.y));
  });
});
