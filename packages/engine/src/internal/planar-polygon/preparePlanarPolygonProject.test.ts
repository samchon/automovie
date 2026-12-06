import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlanarPolygonProject } from "./preparePlanarPolygonProject";

describe("preparePlanarPolygonProject", () => {
  const square = [{ x: -1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: -1 }];

  test("copies a point inside and projects one outside onto the boundary", () => {
    const project = preparePlanarPolygonProject(square);
    const point = { x: 0.5, y: 0 };
    const kept = project(point);
    assert.deepEqual(kept, { x: 0.5, y: 0 });
    assert.notEqual(kept, point);
    assert.deepEqual(project({ x: 3, y: 0 }), { x: 1, y: 0 });
    assert.deepEqual(project({ x: 3, y: 3 }), { x: 1, y: 1 });
  });

  test("answers the boundary whenever the given test says outside", () => {
    // The right edge is the nearest, 0.5 away.
    assert.deepEqual(preparePlanarPolygonProject(square, () => false)({ x: 0.5, y: 0 }), { x: 1, y: 0 });
  });

  test("always projects onto a segment", () => {
    const project = preparePlanarPolygonProject([{ x: 0, y: 0 }, { x: 2, y: 0 }]);
    assert.deepEqual(project({ x: 1, y: 3 }), { x: 1, y: 0 });
    assert.deepEqual(project({ x: 5, y: 0 }), { x: 2, y: 0 });
  });
});
