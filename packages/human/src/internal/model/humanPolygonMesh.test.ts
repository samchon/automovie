import assert from "node:assert/strict";

import type { IAutoMovieMesh, IAutoMovieResolveHumanoidRingModules } from "@automovie/interface";
import { test } from "vitest";

import { humanPolygonMesh } from "./humanPolygonMesh";

test("a reflected polygon band shares cap edges and retains the measured poles", (): void => {
  function ring(y: number): IAutoMovieResolveHumanoidRingModules.IRing {
    return {
      centre: { x: 0, y, z: 0 }, depth: 1, breadth: 2,
      points: [{ x: 1, y, z: 0 }, { x: 0, y, z: -2 }, { x: -1, y, z: 0 }, { x: 0, y, z: 2 }],
    };
  }
  const module: IAutoMovieResolveHumanoidRingModules.IModule = {
    bone: "head", axis: { x: 0, y: 1, z: 0 }, breadth: null,
    rings: [ring(0), ring(1)], pole: { x: 0, y: 2, z: 0 },
  };
  const mesh: IAutoMovieMesh = humanPolygonMesh(module);
  assert.deepEqual(mesh.positions.slice(0, 3), [0, 0, 1]);
  assert.deepEqual(mesh.positions.slice(-3), [0, 2, 0]);
  assert.equal(mesh.indices!.length, 48);
  const edges: Set<string> = new Set();
  for (let i: number = 0; i < mesh.indices!.length; i += 3)
    for (let j: number = 0; j < 3; ++j) {
      const a: number = mesh.indices![i + j]!;
      const b: number = mesh.indices![i + (j + 1) % 3]!;
      assert.ok(!edges.has(`${a}:${b}`));
      edges.add(`${a}:${b}`);
    }
  for (const edge of edges) assert.ok(edges.has(edge.split(":").reverse().join(":")));
  assert.throws(() => humanPolygonMesh({ ...module, rings: [ring(1)] }));
});
