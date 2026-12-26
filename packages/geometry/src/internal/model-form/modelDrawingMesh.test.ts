import type { IAutoMovieConstructionLoft, IAutoMovieConstructionView } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { modelDrawingMesh } from "./modelDrawingMesh";

function loop(name: string, size: number): IAutoMovieConstructionLoft.ILoop {
  return {
    name, sections: [-1, 1].map((station) => ({
      station, outline: [[size, size], [-size, size], [-size, -size], [size, -size]].map(([x, y]) =>
        ({ point: [x!, y!], corner: true })),
    })),
  };
}

test("closes the two ends around an open through hole in a rotated section plane", () => {
  const form: IAutoMovieConstructionLoft = {
    type: "loft", name: "square",
    axis: { type: "straight", origin: { x: 2, y: 0, z: 0 }, u: { x: 0, y: 1, z: 0 }, v: { x: 0, y: 0, z: -1 } },
    loops: [loop("outer", 1), { ...loop("bore", 0.5), hole: true }],
  };
  const mesh = modelDrawingMesh(form);
  assert.deepEqual(modelDrawingMesh(form), mesh);
  const topology = inspectMeshTopology(mesh);
  assert.ok(topology.watertight && !topology.degenerate);
  assert.ok(Math.abs(topology.volume - 6) <= 1e-12);
  const xs = Array.from(mesh.positions).filter((_, i) => i % 3 === 0);
  assert.ok(Math.abs(Math.min(...xs) - 1) <= 1e-12 && Math.abs(Math.max(...xs) - 3) <= 1e-12);
});

test("rejects excessive work before reading outlines or allocating rings", () => {
  let reads: number = 0;
  const view: IAutoMovieConstructionView = {
    type: "view", name: "oversized", axis: { type: "level", origin: null },
    stations: [0, 1], order: 16, samples: 1_000_000, pole: "open",
    get front(): never { ++reads; return assert.fail("front"); },
    get side(): never { ++reads; return assert.fail("side"); },
    get fullness(): never { ++reads; return assert.fail("fullness"); },
  };
  assert.throws(() => modelDrawingMesh(view), /budget/);
  assert.throws(() => modelDrawingMesh({ type: "revolve", profile: [{ x: 1e10, y: 0 }, { x: 1e10, y: 1 }] }), /budget/);
  assert.equal(reads, 0);
});

test("reports bad outlines, negative radii and invalid triangle indices", () => {
  assert.throws(() => modelDrawingMesh({
    type: "loft", name: "broken", axis: { type: "level", origin: null }, loops: [],
  }), /loop/i);
  assert.throws(() => modelDrawingMesh({ type: "revolve", profile: [{ x: -1, y: 0 }, { x: 1, y: 1 }] }), /radii/);
  assert.throws(() => modelDrawingMesh({ type: "mesh", mesh: {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, skin: null, indices: [0, 1, 8],
  } }), /index|indices/i);
});
