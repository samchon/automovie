import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySolidMeshConstraints } from "./AutoMovieGeometrySolidMeshConstraints";

describe("AutoMovieGeometrySolidMeshConstraints", (): void => {
  test("verifies key, turnKey, pairKey, midpoint, images, contains and split across scales and refusals", (): void => {
    assert.equal(
      AutoMovieGeometrySolidMeshConstraints.key({ a: 2, b: 5, turn: 1 }),
      AutoMovieGeometrySolidMeshConstraints.key({ a: 5, b: 2, turn: -1 }),
    );
    assert.equal(
      AutoMovieGeometrySolidMeshConstraints.turnKey(2, 5, 1),
      AutoMovieGeometrySolidMeshConstraints.turnKey(5, 2, -1),
    );
    assert.equal(
      AutoMovieGeometrySolidMeshConstraints.pairKey(2, 5),
      AutoMovieGeometrySolidMeshConstraints.pairKey(5, 2),
    );
    assert.deepEqual(AutoMovieGeometrySolidMeshConstraints.images(1, 0, 2, undefined), [0]);
    assert.equal(AutoMovieGeometrySolidMeshConstraints.images(1, 0, 2, 2 * Math.PI).length, 3);

    for (const scale of [0.1, 1, 10]) {
      const mid = AutoMovieGeometrySolidMeshConstraints.midpoint(
        [0, 2 * scale],
        [4 * scale, 2 * scale],
      );
      assert.deepEqual(mid, [2 * scale, 2 * scale]);

      // T-junction at vertex 2 on segment 0 -> 1
      const vertices: Map<number, AutoMovieVector2Tuple> = new Map([
        [0, [0, 0]],
        [1, [10 * scale, 0]],
        [2, [5 * scale, 0]],
        [3, [5 * scale, 5 * scale]],
      ]);
      const segments = [
        { a: 0, b: 1, turn: 0 },
        { a: 2, b: 3, turn: 0 },
      ];
      const onSeg = AutoMovieGeometrySolidMeshConstraints.contains(
        vertices,
        segments,
        [2.5 * scale, 0],
      );
      const offSeg = AutoMovieGeometrySolidMeshConstraints.contains(
        vertices,
        segments,
        [2.5 * scale, 2 * scale],
      );
      assert.equal(onSeg.success && onSeg.value, true);
      assert.equal(offSeg.success && offSeg.value, false);

      const splitRes = AutoMovieGeometrySolidMeshConstraints.split(vertices, segments);
      assert.equal(splitRes.success, true);
      if (splitRes.success) assert.equal(splitRes.value.length, 3);
    }

    // Refusals: NaN point, non-finite/nonpositive period, NaN vertex coordinate
    const verts: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [0, 0]],
      [1, [10, 0]],
    ]);
    assert.equal(
      AutoMovieGeometrySolidMeshConstraints.contains(verts, [{ a: 0, b: 1, turn: 0 }], [Number.NaN, 0]).success,
      false,
    );
    assert.equal(
      AutoMovieGeometrySolidMeshConstraints.contains(verts, [{ a: 0, b: 1, turn: 0 }], [5, 0], Number.NaN).success,
      false,
    );
    assert.equal(
      AutoMovieGeometrySolidMeshConstraints.split(verts, [{ a: 0, b: 1, turn: 0 }], Number.NaN).success,
      false,
    );
    const nanVerts: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [Number.NaN, 0]],
      [1, [10, 0]],
    ]);
    assert.equal(
      AutoMovieGeometrySolidMeshConstraints.split(nanVerts, [{ a: 0, b: 1, turn: 0 }]).success,
      false,
    );
  });
});
