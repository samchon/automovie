import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlanarPolygonInside } from "./preparePlanarPolygonInside";

describe("preparePlanarPolygonInside", () => {
  const square = [{ x: -1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: -1 }];

  test("includes the interior and the boundary of a clockwise polygon", () => {
    const inside = preparePlanarPolygonInside(square);
    assert.equal(inside({ x: 0, y: 0 }), true);
    assert.equal(inside({ x: 1, y: 0.5 }), true);
    assert.equal(inside({ x: 1, y: 1 }), true);
    assert.equal(inside({ x: 1.01, y: 0 }), false);
  });

  test("holds only on the vertex or segment of a degenerate polygon", () => {
    const vertex = preparePlanarPolygonInside([{ x: 1, y: 2 }]);
    assert.equal(vertex({ x: 1, y: 2 }), true);
    assert.equal(vertex({ x: 1, y: 2.01 }), false);
    const segment = preparePlanarPolygonInside([{ x: 0, y: 0 }, { x: 2, y: 0 }]);
    assert.equal(segment({ x: 1, y: 0 }), true);
    assert.equal(segment({ x: 1, y: 0.01 }), false);
  });

  test("holds nowhere for an empty polygon", () => {
    assert.equal(preparePlanarPolygonInside([])({ x: 0, y: 0 }), false);
  });
});
