import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlanarPolygonIntersect } from "./preparePlanarPolygonIntersect";

describe("preparePlanarPolygonIntersect", () => {
  const square = [{ x: -1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: -1 }];
  const moved = (x: number, y: number) => square.map((p) => ({ x: p.x + x, y: p.y + y }));

  test("clips overlapping squares to their common square, clockwise", () => {
    assert.deepEqual(preparePlanarPolygonIntersect(moved(1.5, 1.5))(square), [
      { x: 0.5, y: 1 },
      { x: 1, y: 1 },
      { x: 1, y: 0.5 },
      { x: 0.5, y: 0.5 },
    ]);
  });

  test("keeps nothing of disjoint squares or for an empty clipper", () => {
    assert.deepEqual(preparePlanarPolygonIntersect(moved(3, 0))(square), []);
    assert.deepEqual(preparePlanarPolygonIntersect([])(square), []);
  });

  test("keeps a point or segment clipper's vertices inside the subject", () => {
    assert.deepEqual(preparePlanarPolygonIntersect([{ x: 0, y: 0 }])(square), [{ x: 0, y: 0 }]);
    assert.deepEqual(preparePlanarPolygonIntersect([{ x: 0, y: 0 }, { x: 5, y: 0 }])(square), [{ x: 0, y: 0 }]);
    assert.deepEqual(preparePlanarPolygonIntersect([{ x: 0, y: 0 }])([]), []);
  });

  test("keeps a point or segment subject's vertices inside the clipper", () => {
    assert.deepEqual(preparePlanarPolygonIntersect(square)([{ x: 0, y: 0 }, { x: 5, y: 0 }]), [{ x: 0, y: 0 }]);
  });
});
