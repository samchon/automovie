import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlanarPolygonVisible } from "./preparePlanarPolygonVisible";

describe("preparePlanarPolygonVisible", () => {
  const square = [{ x: -1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: -1 }];
  const visible = preparePlanarPolygonVisible(square);

  test("runs from the line of sight's end vertex back to its start", () => {
    // Only the right edge, vertex 2 to vertex 3, faces (3, 0).
    assert.deepEqual(visible({ x: 3, y: 0 }), [{ x: 1, y: -1 }, { x: 1, y: 1 }]);
    // The top and right edges face (3, 3).
    assert.deepEqual(visible({ x: 3, y: 3 }), [{ x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }]);
  });

  test("returns fresh vertices", () => {
    assert.ok(visible({ x: 3, y: 0 })!.every((p) => !square.includes(p)));
  });

  test("sees nothing from inside, on the boundary or of an empty polygon", () => {
    assert.equal(visible({ x: 0, y: 0 }), undefined);
    assert.equal(visible({ x: 1, y: 0 }), undefined);
    assert.equal(preparePlanarPolygonVisible([])({ x: 0, y: 0 }), undefined);
  });
});
