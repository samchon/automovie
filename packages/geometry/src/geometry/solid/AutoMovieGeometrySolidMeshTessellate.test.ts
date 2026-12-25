import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { IAutoMovieSolidMesh } from "./IAutoMovieSolidMesh";
import { AutoMovieGeometrySolidMeshTessellate } from "./AutoMovieGeometrySolidMeshTessellate";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

describe("AutoMovieGeometrySolidMeshTessellate", (): void => {
  test("verifies point, seam, close and bridge across scales, orientations and refusals", (): void => {
    const period: number = 2 * Math.PI;
    const cylSurface = (name: string, r: number): IAutoMovieSolidSurface => ({
      name,
      orientation: 1,
      period,
      point: (u: number, v: number) => ({
        success: true,
        value: [r * AutoMovieGeometryMath.cos(v), u, r * AutoMovieGeometryMath.sin(v)],
      }),
      jet: (u: number, v: number) => ({
        success: true,
        value: {
          p: [r * AutoMovieGeometryMath.cos(v), u, r * AutoMovieGeometryMath.sin(v)],
          u: [0, 1, 0],
          v: [-r * AutoMovieGeometryMath.sin(v), 0, r * AutoMovieGeometryMath.cos(v)],
          uu: [0, 0, 0],
          uv: [0, 0, 0],
          vv: [-r * AutoMovieGeometryMath.cos(v), 0, -r * AutoMovieGeometryMath.sin(v)],
        },
      }),
    });

    for (const scale of [0.1, 1, 10]) {
      const r: number = 5 * scale;
      const host = cylSurface("host", r);
      const part = cylSurface("part", r);
      const blend = cylSurface("blend", r);

      const pt = AutoMovieGeometrySolidMeshTessellate.point(host, 2 * scale, 0);
      assert.equal(pt.success, true);
      if (pt.success) assert.ok(Math.abs(pt.value[0] - r) <= 1e-11 * scale);

      const phases: number[] = [0, Math.PI / 2, Math.PI, 1.5 * Math.PI];
      const mesh: IAutoMovieSolidMesh.IMesh = {
        positions: [],
        indices: [],
        coordinates: [],
        owners: [],
      };
      const joined = AutoMovieGeometrySolidMeshTessellate.seam(mesh, {
        host,
        part,
        blend,
        phases,
        length: 4 * scale,
        hostLoop: { kind: "start", chart: phases.map((v: number): [number, number] => [0, v]) },
        partLoop: { kind: "end", chart: phases.map((v: number): [number, number] => [4 * scale, v]) },
        rows: 2,
      });
      assert.equal(joined.success, true);
      assert.ok(mesh.indices.length > 0);
      if (joined.success) {
        assert.equal(joined.value.host.vertices.length, 4);
        assert.equal(joined.value.part.vertices.length, 4);
      }

      // bridge between two offset rings
      const bridgeMesh: IAutoMovieSolidMesh.IMesh = {
        positions: [
          r, 0, 0, 0, 0, r, -r, 0, 0, 0, 0, -r,
          r, scale, 0, 0, scale, r, -r, scale, 0, 0, scale, -r,
        ],
        indices: [],
        coordinates: new Array<number>(24).fill(0),
        owners: [],
      };
      const tris = AutoMovieGeometrySolidMeshTessellate.bridge(
        bridgeMesh,
        [0, 1, 2, 3],
        [4, 5, 6, 7],
        [0, 1, 0],
      );
      assert.equal(tris.length, 8);

      // close emits oriented fan
      AutoMovieGeometrySolidMeshTessellate.close(bridgeMesh, [[0, 1, 2]], host, false);
      assert.deepEqual(bridgeMesh.indices, [0, 2, 1]);
    }

    // Refusals: non-finite/nonpositive rows, length, period, or NaN phase in seam
    const badHost = cylSurface("bad", 5);
    const emptyMesh: IAutoMovieSolidMesh.IMesh = {
      positions: [],
      indices: [],
      coordinates: [],
      owners: [],
    };
    assert.equal(
      AutoMovieGeometrySolidMeshTessellate.seam(emptyMesh, {
        host: badHost,
        part: badHost,
        blend: { ...badHost, period: Number.POSITIVE_INFINITY },
        phases: [0, Math.PI / 2, Math.PI, 1.5 * Math.PI],
        length: 4,
        hostLoop: { kind: "start", chart: [[0, 0], [0, 1], [0, 2], [0, 3]] },
        partLoop: { kind: "end", chart: [[4, 0], [4, 1], [4, 2], [4, 3]] },
        rows: 2,
      }).success,
      false,
    );
    assert.equal(
      AutoMovieGeometrySolidMeshTessellate.seam(emptyMesh, {
        host: badHost,
        part: badHost,
        blend: badHost,
        phases: [0, Number.NaN, Math.PI, 1.5 * Math.PI],
        length: 4,
        hostLoop: { kind: "start", chart: [[0, 0], [0, 1], [0, 2], [0, 3]] },
        partLoop: { kind: "end", chart: [[4, 0], [4, 1], [4, 2], [4, 3]] },
        rows: 2,
      }).success,
      false,
    );
  });
});
