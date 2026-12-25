import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import assert from "node:assert/strict";
import { test } from "vitest";

import { solidBodyCreate } from "../solid-body/solidBodyCreate";
import { solidBodyDraw } from "../solid-body/solidBodyDraw";

import { extendConstructionPoleGrid } from "./extendConstructionPoleGrid";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const solidMeshWriteOwner = AutoMovieGeometrySolidMeshOperations.solidMeshWriteOwner;

test("a wavy trim in each polar fan keeps both exact cycles on the drawn sphere", () => {
  const sphere: IAutoMovieSolidSurface = {
    name: "sphere",
    orientation: 1,
    period: 2 * Math.PI,
    jet(u, v) {
      const a = Math.cos(u);
      const b = Math.sin(u);
      const c = Math.cos(v);
      const d = Math.sin(v);
      return { success: true, value: {
        p: [b * c, b * d, a], u: [a * c, a * d, -b], v: [-b * d, b * c, 0],
        uu: [-b * c, -b * d, -a], uv: [-a * d, a * c, 0], vv: [-b * c, -b * d, 0],
      } };
    },
  };
  const stations = [0.4, 1, 2, Math.PI - 0.4];
  const phases = Array.from({ length: 16 }, (_, i) => i * Math.PI / 8);
  const body = solidBodyCreate("zone", [{ surface: sphere, stations, phases }]);
  const face = body.faces[0]!;
  const owner = solidMeshWriteOwner(body.mesh, sphere);
  for (const kind of ["start", "end"] as const) {
    const chart = phases.map((v): [number, number] => {
      const angle = 0.42 + 0.15 * Math.cos(v);
      return [kind === "start" ? angle : Math.PI - angle, v];
    });
    const vertices = chart.map(([u, v]) => {
      const sample = sphere.jet(u, v);
      assert.ok(sample.success);
      body.mesh.positions.push(...sample.value.p);
      body.mesh.coordinates.push(owner, u, v);
      return body.mesh.positions.length / 3 - 1;
    });
    face.cycles.push({ kind, vertices, chart, neighbours: [] });
  }
  extendConstructionPoleGrid(face, 0, Math.PI);
  const result = solidBodyDraw(body);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.equal(stations.length, 4);
  const edges = new Set<string>();
  for (let i = 0; i < body.mesh.indices.length; ++i) {
    const j = i % 3 === 2 ? i - 2 : i + 1;
    edges.add([body.mesh.indices[i], body.mesh.indices[j]].sort().join("/"));
  }
  for (const { vertices } of face.cycles)
    for (const [i, a] of vertices.entries()) {
      const b = vertices[(i + 1) % vertices.length]!;
      assert.ok(edges.has([a, b].sort().join("/")));
    }
});
