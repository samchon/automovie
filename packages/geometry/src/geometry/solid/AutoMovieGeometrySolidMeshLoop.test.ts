import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieSolidMesh } from "./IAutoMovieSolidMesh";
import { AutoMovieGeometrySolidMeshLoop } from "./AutoMovieGeometrySolidMeshLoop";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

describe("AutoMovieGeometrySolidMeshLoop", (): void => {
  test("verifies keeps, prepare, nearest, arc and aligned across scales, axes and no-value cases", (): void => {
    const unitJet: IAutoMovieSolidSurface.IJet = {
      p: [0, 0, 0],
      u: [1, 0, 0],
      v: [0, 1, 0],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    };

    for (const scale of [0.1, 1, 10]) {
      const hole: IAutoMovieSolidMesh.ILoop = {
        kind: "hole",
        vertices: [0, 1, 2, 3],
        chart: [
          [0, 0],
          [10 * scale, 0],
          [10 * scale, 10 * scale],
          [0, 10 * scale],
        ],
      };

      assert.equal(
        AutoMovieGeometrySolidMeshLoop.keeps(hole, 5 * scale, 5 * scale, unitJet, scale, undefined),
        false,
      );
      assert.equal(
        AutoMovieGeometrySolidMeshLoop.keeps(hole, 10.5 * scale, 5 * scale, unitJet, scale, undefined),
        false,
      );
      assert.equal(
        AutoMovieGeometrySolidMeshLoop.keeps(hole, 15 * scale, 5 * scale, unitJet, scale, undefined),
        true,
      );

      const classify = AutoMovieGeometrySolidMeshLoop.prepare([hole], undefined);
      assert.equal(classify(5 * scale, 5 * scale, unitJet, scale), false);
      assert.equal(classify(15 * scale, 5 * scale, unitJet, scale), true);

      // Nonpositive / non-finite period matches live keeps fallback
      const fallbackZero = AutoMovieGeometrySolidMeshLoop.prepare([hole], 0);
      assert.equal(
        fallbackZero(15 * scale, 5 * scale, unitJet, scale),
        AutoMovieGeometrySolidMeshLoop.keeps(hole, 15 * scale, 5 * scale, unitJet, scale, 0),
      );
      const fallbackNaN = AutoMovieGeometrySolidMeshLoop.prepare([hole], Number.NaN);
      assert.equal(
        fallbackNaN(15 * scale, 5 * scale, unitJet, scale),
        AutoMovieGeometrySolidMeshLoop.keeps(hole, 15 * scale, 5 * scale, unitJet, scale, Number.NaN),
      );

      const meanDist = AutoMovieGeometrySolidMeshLoop.nearest(
        hole,
        [[5 * scale, -2 * scale], [5 * scale, 12 * scale]],
        undefined,
      );
      assert.ok(Math.abs(meanDist - 2 * scale) <= 1e-11 * scale);

      const mesh: IAutoMovieSolidMesh.IMesh = {
        positions: [
          0, 0, 0,
          scale, 0, 0,
          scale, scale, 0,
          0, scale, 0,
        ],
        indices: [],
        coordinates: [0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1],
        owners: [],
      };
      const arc = AutoMovieGeometrySolidMeshLoop.arc(mesh, [0, 1, 2, 3]);
      assert.equal(arc.length, 4);
      assert.ok(Math.abs(arc[0]!) <= 1e-12);
      assert.ok(Math.abs(arc[1]! - Math.PI / 2) <= 1e-12);
      assert.ok(Math.abs(arc[2]! - Math.PI) <= 1e-12);

      // Reversed and rotated cycle aligns back to [0, 1, 2, 3]
      const aligned = AutoMovieGeometrySolidMeshLoop.aligned(mesh, [0, 1, 2, 3], [2, 1, 0, 3]);
      assert.deepEqual(aligned, [0, 1, 2, 3]);
    }

    // Empty loop gives infinite nearest distance; collapsed loop gives all-zero arc
    assert.equal(
      AutoMovieGeometrySolidMeshLoop.nearest({ kind: "hole", vertices: [], chart: [] }, [[0, 0]], undefined),
      Infinity,
    );
    const collapsedMesh: IAutoMovieSolidMesh.IMesh = {
      positions: [0, 0, 0, 0, 0, 0],
      indices: [],
      coordinates: [0, 0, 0, 0, 0, 0],
      owners: [],
    };
    assert.deepEqual(AutoMovieGeometrySolidMeshLoop.arc(collapsedMesh, [0, 1]), [0, 0]);
  });
});
