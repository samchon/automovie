import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import assert from "node:assert/strict";
import type { IAutoMovieGeometryError } from "@automovie/interface";
import { test } from "vitest";

import { solidMeshCreate } from "./solidMeshCreate";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const solidMeshTessellateSeam = AutoMovieGeometrySolidMeshOperations.solidMeshTessellateSeam;
const solidMeshWriteOwner = AutoMovieGeometrySolidMeshOperations.solidMeshWriteOwner;
const solidMeshWriteVertex = AutoMovieGeometrySolidMeshOperations.solidMeshWriteVertex;

test("a surface refusal after one completed seam column restores the mesh", (): void => {
  const host: IAutoMovieSolidSurface = {
    name: "host",
    period: 2 * Math.PI,
    orientation: 1,
    jet: (u, v) => ({
      success: true,
      value: {
        p: [Math.cos(v), u, Math.sin(v)],
        u: [0, 1, 0],
        v: [-Math.sin(v), 0, Math.cos(v)],
        uu: [0, 0, 0],
        uv: [0, 0, 0],
        vv: [-Math.cos(v), 0, -Math.sin(v)],
      },
    }),
  };
  const part: IAutoMovieSolidSurface = { ...host, name: "part" };
  const failure: ReturnType<typeof refuseGeometry> = refuseGeometry("surface", "The blend midpoint has no source jet.", {
    path: "blend.jet", value: { u: 0.5, v: Math.PI / 2 },
  });
  const first: IAutoMovieGeometryError = { ...failure.errors[0]!, severity: "warning", reason: "first" };
  const last: IAutoMovieGeometryError = { ...first, reason: "last" };
  const blend: IAutoMovieSolidSurface = {
    ...host, name: "blend",
    jet: (u, v) => v === Math.PI / 2
      ? { ...failure, warnings: [last] }
      : { ...host.jet(u, v), warnings: [first] },
  };
  const phases: number[] = [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2];
  const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
  solidMeshWriteVertex(mesh, [1, 0, 0], solidMeshWriteOwner(mesh, host), 0, 0);
  const result: ReturnType<typeof solidMeshTessellateSeam> = solidMeshTessellateSeam(mesh, {
    host, part, blend, phases, length: 1, rows: 2,
    hostLoop: { kind: "end", chart: phases.map((v) => [0, v]) },
    partLoop: { kind: "start", chart: phases.map((v) => [1, v]) },
  });
  assert.deepEqual(result, { ...failure, warnings: [first, last] });
  assert.deepEqual(mesh.positions, [1, 0, 0]);
  assert.deepEqual(mesh.coordinates, [0, 0, 0]);
  assert.deepEqual(mesh.indices, []);
  assert.deepEqual(mesh.owners.map((owner) => owner.name), ["host"]);
});
