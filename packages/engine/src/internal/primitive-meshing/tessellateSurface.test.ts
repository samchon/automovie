import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSurface } from "@automovie/interface";

import { tessellateSurface } from "./tessellateSurface";

describe("tessellateSurface", (): void => {
  test("subdivides a heightfield footprint along lattice cuts and evaluates knot heights", (): void => {
    // A [0, 2] x [0, 2] footprint over a 3 x 3 lattice at spacing 1 m -> 4 clipped cells = 8 triangles, 9 vertices!
    const hill: IAutoMovieSurface = {
      id: "hill",
      kind: "floor",
      polygon: [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 2, y: 0, z: 2 },
        { x: 0, y: 0, z: 2 },
      ],
      anchor: { x: 0, y: 0, z: 0 },
      height: {
        kind: "heightfield",
        originX: 0,
        originZ: 0,
        spacingX: 1,
        spacingZ: 1,
        columns: 3,
        rows: 3,
        samples: [0, 0, 0, 0, 1.5, 0, 0, 0, 0],
      },
    };
    const mesh = tessellateSurface(hill)!;
    assert.ok(mesh !== null);
    assert.equal(mesh.positions.length, 9 * 3);
    assert.equal(mesh.indices.length, 8 * 3);
    // Centre vertex at (1, 1.5, 1) must appear in the tessellated positions!
    const heights = mesh.positions.filter((_: number, i: number) => i % 3 === 1);
    assert.ok(heights.some((y) => Math.abs(y - 1.5) <= 1e-12));
  });

  test("tessellates constant-height surfaces directly and returns null for degenerate footprints", (): void => {
    const flat: IAutoMovieSurface = {
      id: "pad",
      kind: "platform",
      polygon: [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 2, y: 0, z: 1 },
        { x: 0, y: 0, z: 1 },
      ],
      anchor: { x: 0, y: 3, z: 0 },
    };
    const flatMesh = tessellateSurface(flat)!;
    assert.equal(flatMesh.positions.length, 4 * 3);
    assert.equal(flatMesh.indices.length, 2 * 3);

    const degenerate: IAutoMovieSurface = {
      id: "line",
      kind: "platform",
      polygon: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
      ],
      anchor: { x: 0, y: 0, z: 0 },
    };
    assert.equal(tessellateSurface(degenerate), null);
  });
});
