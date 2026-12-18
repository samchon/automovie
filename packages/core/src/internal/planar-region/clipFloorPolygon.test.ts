import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { clipFloorPolygon } from "./clipFloorPolygon";

describe("clipFloorPolygon", () => {
  const square = [
    { x: 0, y: 0.3, z: 0 },
    { x: 2, y: 0.3, z: 0 },
    { x: 2, y: 0.3, z: 2 },
    { x: 0, y: 0.3, z: 2 },
  ];

  test("keeps the half-plane on the normal's side with its edge crossings", () => {
    assert.deepEqual(clipFloorPolygon(square, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), [
      { x: 1, y: 0.3, z: 0 },
      { x: 2, y: 0.3, z: 0 },
      { x: 2, y: 0.3, z: 2 },
      { x: 1, y: 0.3, z: 2 },
    ]);
  });

  test("keeps all or nothing for a plane outside the polygon", () => {
    assert.deepEqual(clipFloorPolygon(square, { x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), square);
    assert.deepEqual(clipFloorPolygon(square, { x: 3, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), []);
  });

  test("keeps the height of a crossed edge's first end", () => {
    const slope = [
      { x: 0, y: 1, z: 0 },
      { x: 2, y: 5, z: 0 },
      { x: 2, y: 5, z: 2 },
    ];
    assert.deepEqual(clipFloorPolygon(slope, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), [
      { x: 1, y: 5, z: 1 },
      { x: 1, y: 1, z: 0 },
      { x: 2, y: 5, z: 0 },
      { x: 2, y: 5, z: 2 },
    ]);
  });
});
