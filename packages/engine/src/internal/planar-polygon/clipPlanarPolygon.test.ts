import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clipPlanarPolygon } from "./clipPlanarPolygon";

describe("clipPlanarPolygon", () => {
  // The clockwise unit square.
  const square = [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }];

  test("keeps the half where the side is not negative, as a clockwise hull", () => {
    // x >= 0.5 crosses the top and bottom edges at their midpoints.
    assert.deepEqual(
      clipPlanarPolygon(square, (p) => p.x - 0.5),
      [{ x: 0.5, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 0.5, y: 0 }],
    );
  });

  test("keeps nothing when every vertex is on the negative side", () => {
    assert.deepEqual(clipPlanarPolygon(square, () => -1), []);
  });

  test("keeps a polygon wholly on the kept side as fresh vertices", () => {
    const kept = clipPlanarPolygon(square, () => 1);
    assert.deepEqual(kept, [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 0 }]);
    assert.ok(kept.every((p) => !square.includes(p)));
  });
});
