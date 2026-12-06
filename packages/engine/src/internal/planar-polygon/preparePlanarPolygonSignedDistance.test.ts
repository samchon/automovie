import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlanarPolygonSignedDistance } from "./preparePlanarPolygonSignedDistance";

describe("preparePlanarPolygonSignedDistance", () => {
  const square = [{ x: -1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: -1 }];

  test("is negative inside and positive outside", () => {
    const distance = preparePlanarPolygonSignedDistance(square);
    assert.equal(distance({ x: 0, y: 0 }), -1);
    assert.equal(distance({ x: 0.5, y: 0 }), -0.5);
    assert.equal(distance({ x: 3, y: 0 }), 2);
    assert.equal(distance({ x: 4, y: 5 }), 5);
  });

  test("is unsigned for a segment and NaN for no vertex", () => {
    const segment = preparePlanarPolygonSignedDistance([{ x: 0, y: 0 }, { x: 0, y: 2 }]);
    assert.equal(segment({ x: 3, y: 1 }), 3);
    assert.equal(segment({ x: -3, y: 1 }), 3);
    assert.ok(Number.isNaN(preparePlanarPolygonSignedDistance([])({ x: 0, y: 0 })));
  });
});
