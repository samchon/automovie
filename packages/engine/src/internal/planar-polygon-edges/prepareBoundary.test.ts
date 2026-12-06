import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBoundary } from "./prepareBoundary";

describe("prepareBoundary", () => {
  // The clockwise unit square.
  const square = [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }];
  const boundary = prepareBoundary(square);

  test("finds the nearest edge point from inside and outside", () => {
    assert.deepEqual(boundary({ x: 0.25, y: 0.5 }), { nearest: { x: 0, y: 0.5 }, distance: 0.25 });
    assert.deepEqual(boundary({ x: 2, y: 0.5 }), { nearest: { x: 1, y: 0.5 }, distance: 1 });
  });

  test("answers a corner from its diagonal region", () => {
    const corner = boundary({ x: 2, y: 2 });
    assert.deepEqual(corner.nearest, { x: 1, y: 1 });
    assert.ok(Math.abs(corner.distance - Math.SQRT2) <= 1e-15);
  });

  test("keeps the first edge on a tie", () => {
    // The centre lies 0.5 from every edge; the first edge runs up x = 0.
    assert.deepEqual(boundary({ x: 0.5, y: 0.5 }), { nearest: { x: 0, y: 0.5 }, distance: 0.5 });
  });

  test("reads one vertex as a point and two as one segment", () => {
    const vertex = { x: 1, y: 2 };
    const point = prepareBoundary([vertex])({ x: 4, y: 6 });
    assert.deepEqual(point, { nearest: { x: 1, y: 2 }, distance: 5 });
    assert.notEqual(point.nearest, vertex);
    assert.deepEqual(prepareBoundary([{ x: 0, y: 0 }, { x: 2, y: 0 }])({ x: 1, y: -1 }), {
      nearest: { x: 1, y: 0 },
      distance: 1,
    });
  });
});
