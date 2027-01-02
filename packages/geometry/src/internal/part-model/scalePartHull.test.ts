import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { summarizePhysicalHullFaces } from "../convex-hull/physical-hull/summarizePhysicalHullFaces";
import { prismCell } from "../model-form/prismCell";
import { mirrorPartGeometry } from "./mirrorPartGeometry";
import { scalePartGeometry } from "./scalePartGeometry";
import { scalePartHull } from "./scalePartHull";

const box = () => prismCell([
  { x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 },
], 2)!;

test("scaling a prepared hull keeps its corners and never tests its interior points against the faces again", () => {
  for (const count of [8, 16]) for (const stored of [true, false]) {
    const { points: corners, hull } = box().cell!;
    const points = [...corners, ...Array.from({ length: count }, (_, i) => ({ x: i / count, y: 0, z: 0 }))];
    let reads = 0;
    const faces = hull.faces.map(({ normal, loop, offset }) => ({
      normal: { ...normal, get x() { ++reads; return normal.x; } },
      loop: stored ? loop.map((v) => ({ ...v })) : loop,
      offset,
    }));
    const source = summarizePhysicalHullFaces(points, faces, points.map((_, i) => i < corners.length), 2e-9);
    assert.ok(reads >= faces.length + count);
    reads = 0;
    const scaled = scalePartHull(points, source, 2);
    const copy = scaled.hull!;
    assert.equal(reads, 0);
    assert.deepEqual(copy.centre, { x: 0, y: 0, z: 0 });
    assert.equal(copy.radius, 2 * Math.sqrt(3));
    assert.equal(copy.depth, 2);
    assert.equal(copy.buried, 2);
    assert.equal(copy.tolerance, 4e-9);
    assert.equal(copy.vertices.length, 8);
    for (const face of copy.faces) for (const v of face.loop) {
      assert.ok(scaled.points.includes(v));
      assert.ok(copy.vertices.includes(v));
    }
    assert.equal(copy.edges?.length, 12);
    assert.equal(copy.flat!.planes[3], 2);
    assert.ok(reads > 0);
    assert.equal(copy.flat, copy.flat);
  }
});

const a = { x: -0.5, y: 0.25, z: -0.25 };
const b = { x: 0.25, y: -0.5, z: 0.25 };
const capsule = { a, b, radii: { x: 0.25, y: 0.5, z: 0.125 }, excess: 3 };

test.each([true, false])("the exact capsule grows with its hull, shared cell %s", (shared) => {
  const { cell, solid } = box();
  assert.ok(cell && solid?.kind === "hull");
  for (const factor of [2, 0.25]) {
    const scaled: IAutoMoviePhysicalShape | undefined = scalePartGeometry(cell.geometry, shared ? cell : null, [
      { ...solid, affineCapsule: capsule },
    ], factor).solids[0];
    assert.ok(scaled?.kind === "hull");
    assert.deepEqual(scaled.affineCapsule, {
      a: { x: -factor / 2, y: factor / 4, z: -factor / 4 },
      b: { x: factor / 4, y: -factor / 2, z: factor / 4 },
      radii: { x: factor / 4, y: factor / 2, z: factor / 8 },
      excess: 3 * factor,
    });
  }
});

test.each([true, false])("the exact capsule turns over with its hull, shared cell %s", (shared) => {
  const { cell, solid } = box();
  assert.ok(cell && solid?.kind === "hull");
  for (const axis of ["x", "y", "z"] as const) {
    const mirrored: IAutoMoviePhysicalShape | undefined = mirrorPartGeometry(cell.geometry, shared ? cell : null, [
      { ...solid, affineCapsule: capsule },
    ], axis).solids[0];
    assert.ok(mirrored?.kind === "hull");
    assert.deepEqual(mirrored.affineCapsule, {
      ...capsule, a: { ...a, [axis]: -a[axis] }, b: { ...b, [axis]: -b[axis] },
    });
  }
});
