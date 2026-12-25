import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieSolidMesh } from "./IAutoMovieSolidMesh";
import { AutoMovieGeometrySolidMeshWrite } from "./AutoMovieGeometrySolidMeshWrite";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

describe("AutoMovieGeometrySolidMeshWrite", (): void => {
  test("verifies owner, vertex, emit, normal, facing and outward across scales, orientations and refusals", (): void => {
    for (const scale of [0.1, 1, 10]) {
      const planeSurface = (orientation: 1 | -1): IAutoMovieSolidSurface => ({
        name: `plane_${scale}_${orientation}`,
        orientation,
        jet: (u: number, v: number) => ({
          success: true,
          value: {
            p: [u * scale, v * scale, 0],
            u: [scale, 0, 0],
            v: [0, scale, 0],
            uu: [0, 0, 0],
            uv: [0, 0, 0],
            vv: [0, 0, 0],
          },
        }),
      });

      const posSurf = planeSurface(1);
      const negSurf = planeSurface(-1);
      const mesh: IAutoMovieSolidMesh.IMesh = {
        positions: [],
        indices: [],
        coordinates: [],
        owners: [],
      };

      const o0 = AutoMovieGeometrySolidMeshWrite.owner(mesh, posSurf);
      const o0Again = AutoMovieGeometrySolidMeshWrite.owner(mesh, posSurf);
      assert.equal(o0, 0);
      assert.equal(o0Again, 0);

      const v0 = AutoMovieGeometrySolidMeshWrite.vertex(mesh, [0, 0, 0], o0, 0, 0);
      const v1 = AutoMovieGeometrySolidMeshWrite.vertex(mesh, [scale, 0, 0], o0, 1, 0);
      const v2 = AutoMovieGeometrySolidMeshWrite.vertex(mesh, [0, scale, 0], o0, 0, 1);
      assert.deepEqual([v0, v1, v2], [0, 1, 2]);

      const n = AutoMovieGeometrySolidMeshWrite.normal(mesh, [v0, v1, v2]);
      assert.ok(Math.abs(n[2] - scale * scale) <= 1e-12 * scale * scale);

      const outPos = AutoMovieGeometrySolidMeshWrite.outward(posSurf, 0.5, 0.5);
      const outNeg = AutoMovieGeometrySolidMeshWrite.outward(negSurf, 0.5, 0.5);
      assert.equal(outPos.success, true);
      assert.equal(outNeg.success, true);
      if (outPos.success) assert.ok(outPos.value[2] > 0);
      if (outNeg.success) assert.ok(outNeg.value[2] < 0);

      const faceRes = AutoMovieGeometrySolidMeshWrite.facing(mesh, posSurf, [v0, v1, v2]);
      assert.equal(faceRes.success, true);
      if (faceRes.success) assert.ok(Math.abs(faceRes.value[2] - 3) <= 1e-12);

      // Emit with flipped orientation callback (facing -Z flips [0, 1, 2] to [0, 2, 1])
      AutoMovieGeometrySolidMeshWrite.emit(mesh, [[v0, v1, v2]], (): [number, number, number] => [0, 0, -1]);
      assert.deepEqual(mesh.indices, [0, 2, 1]);

      // Emit with explicit positive sign keeps winding
      AutoMovieGeometrySolidMeshWrite.emit(mesh, [[v0, v1, v2]], 1, true);
      assert.deepEqual(mesh.indices, [0, 2, 1, 0, 1, 2]);
    }

    // Refusal propagation when surface.jet fails
    const failingSurface: IAutoMovieSolidSurface = {
      name: "fail",
      orientation: 1,
      jet: () => ({
        success: false,
        value: null,
        errors: [
          {
            domain: "geometry",
            kind: "surface",
            severity: "error",
            path: "$input",
            value: null,
            expected: "point inside surface domain",
            fix: "evaluate inside the surface domain",
            reason: "outside domain",
          },
        ],
      }),
    };
    const emptyMesh: IAutoMovieSolidMesh.IMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [],
      coordinates: [0, 0, 0, 0, 1, 0, 0, 0, 1],
      owners: [],
    };
    assert.equal(AutoMovieGeometrySolidMeshWrite.outward(failingSurface, 0, 0).success, false);
    assert.equal(AutoMovieGeometrySolidMeshWrite.facing(emptyMesh, failingSurface, [0, 1, 2]).success, false);
  });
});
