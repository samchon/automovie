import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPlanarHull as PlanarHull } from "./AutoMovieGeometryPlanarHull";

describe("AutoMovieGeometryPlanarHull", (): void => {
  test("prepareVertices, preparePerimeter and prepareBoundaryLength hold across keys, shapes and scales", (): void => {
    const readXY = PlanarHull.prepareVertices("x", "y");
    const perimeterXY = PlanarHull.preparePerimeter("x", "y");
    const lengthXY = PlanarHull.prepareBoundaryLength("x", "y");

    for (const scale of [1e-3, 1, 1e3]) {
      const p0 = { x: 0, y: 0, tag: "a" };
      const p1 = { x: 4 * scale, y: 0, tag: "b" };
      const p2 = { x: 4 * scale, y: 3 * scale, tag: "c" };
      const p3 = { x: 0, y: 3 * scale, tag: "d" };
      const midEdge = { x: 2 * scale, y: 0, tag: "edge" };
      const interior = { x: 1.5 * scale, y: 1.2 * scale, tag: "inside" };
      const hull = readXY([interior, p2, midEdge, p0, p3, p1]);
      assert.deepEqual(hull, [p0, p1, p2, p3]);
      assert.equal(hull[0], p0);
      assert.ok(Math.abs(perimeterXY([interior, p2, midEdge, p0, p3, p1]) - 14 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(lengthXY(hull) - 14 * scale) <= 1e-11 * scale);

      const segment = [
        { x: 0, y: 0 },
        { x: 3 * scale, y: 4 * scale },
        { x: 1.5 * scale, y: 2 * scale },
      ];
      assert.ok(Math.abs(perimeterXY(segment) - 10 * scale) <= 1e-11 * scale);
    }

    const readTuple = PlanarHull.prepareVertices(0, 1);
    const perimeterTuple = PlanarHull.preparePerimeter(0, 1);
    const lengthTuple = PlanarHull.prepareBoundaryLength(0, 1);
    const tri: readonly (readonly [number, number])[] = [
      [0, 0],
      [3, 0],
      [0, 4],
      [1, 1],
    ];
    const triHull = readTuple(tri);
    assert.equal(triHull.length, 3);
    assert.ok(Math.abs(perimeterTuple(tri) - 12) <= 1e-12);
    assert.ok(Math.abs(lengthTuple(triHull) - 12) <= 1e-12);

    assert.deepEqual(readXY([]), []);
    assert.deepEqual(readXY([{ x: 5, y: -2 }]), [{ x: 5, y: -2 }]);
    assert.equal(perimeterXY([]), 0);
    assert.equal(perimeterXY([{ x: 5, y: -2 }]), 0);
    assert.equal(lengthXY([]), 0);
    assert.equal(lengthXY([{ x: 5, y: -2 }]), 0);
  });
});
