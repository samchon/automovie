import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLineOfSight } from "./prepareLineOfSight";

describe("prepareLineOfSight", () => {
  // The clockwise unit square: edges 0 (x = 0), 1 (y = 1), 2 (x = 1), 3 (y = 0).
  const square = [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }];
  const sight = prepareLineOfSight(square);

  test("bounds the one edge an observer beside it sees", () => {
    // Only edge 2, from vertex 2 to vertex 3, faces x > 1.
    assert.deepEqual(sight({ x: 2, y: 0.5 }), { start: 2, end: 3 });
  });

  test("bounds two edges seen from a corner's diagonal", () => {
    // Edges 1 and 2 face (2, 2): the chain runs from vertex 1 to vertex 3.
    assert.deepEqual(sight({ x: 2, y: 2 }), { start: 1, end: 3 });
  });

  test("wraps a chain across the last edge", () => {
    // Edges 3 and 0 face (-1, -1): the chain runs from vertex 3 to vertex 1.
    assert.deepEqual(sight({ x: -1, y: -1 }), { start: 3, end: 1 });
  });

  test("sees nothing from inside or on the boundary", () => {
    assert.equal(sight({ x: 0.5, y: 0.5 }), undefined);
    assert.equal(sight({ x: 1, y: 0.5 }), undefined);
  });

  test("handles empty, point and segment polygons", () => {
    assert.equal(prepareLineOfSight([])({ x: 0, y: 0 }), undefined);
    const point = prepareLineOfSight([{ x: 1, y: 1 }]);
    assert.equal(point({ x: 1, y: 1 }), undefined);
    assert.deepEqual(point({ x: 2, y: 1 }), { start: 0, end: 0 });
    const segment = prepareLineOfSight([{ x: 0, y: 0 }, { x: 0, y: 2 }]);
    assert.equal(segment({ x: 0, y: 1 }), undefined);
    assert.deepEqual(segment({ x: -1, y: 1 }), { start: 0, end: 1 });
    assert.deepEqual(segment({ x: 1, y: 1 }), { start: 1, end: 0 });
  });
});
