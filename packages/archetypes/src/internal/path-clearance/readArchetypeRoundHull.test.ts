import assert from "node:assert/strict";
import { AutoMovieCorePhysicalHullFaces } from "@automovie/core";
import { describe, test } from "vitest";

import type { IArchetypeRoundHull } from "./IArchetypeRoundHull";
import { readArchetypeRoundHull } from "./readArchetypeRoundHull";

describe("readArchetypeRoundHull", (): void => {
  test("shares rim preparation across interleaved parts but isolates their hulls", (): void => {
    const pool: Map<string, IArchetypeRoundHull> = new Map();
    const first: IArchetypeRoundHull = readArchetypeRoundHull(1, 0.5, 1, -0.5, pool);
    const cone: IArchetypeRoundHull = readArchetypeRoundHull(1, 0.5, null, -0.5, pool);
    const other: IArchetypeRoundHull = readArchetypeRoundHull(1, 0.25, 1, -0.25, pool);
    const copy: IArchetypeRoundHull = readArchetypeRoundHull(1, 0.5, 1, -0.5, pool);
    assert.equal(copy.points, first.points);
    assert.notEqual(copy.hull, first.hull);
    assert.equal(cone.hull.vertices.length, 13);
    assert.equal(copy.hull.vertices.length, 24);
    assert.equal(copy.hull.faces.length, 14);
    // Axis-aligned caps and a regular dodecagon of circumradius one.
    assert.ok(Math.abs(copy.hull.depth - 0.5) < 1e-14);
    assert.ok(Math.abs(copy.hull.radius - Math.sqrt(1.25)) < 1e-14);
    assert.ok(Math.abs(other.hull.depth - 0.25) < 1e-14);
    assert.deepEqual(copy.hull, AutoMovieCorePhysicalHullFaces.build(copy.points));
    copy.hull.faces[0]!.loop[0]!.x = 31;
    copy.hull.flat!.planes.fill(17);
    assert.deepEqual(first.hull, AutoMovieCorePhysicalHullFaces.build(first.points));
  });

  test("preserves distinct lower rim reads and the sign of zero", (): void => {
    const pool: Map<string, IArchetypeRoundHull> = new Map();
    readArchetypeRoundHull(1, 0.5, 1, -0.5, pool);
    for (const [radius, bottom] of [[2, -0.5], [1, -1], [-0, -0.5]] satisfies [number, number][]) {
      const edited: IArchetypeRoundHull = readArchetypeRoundHull(1, 0.5, radius, bottom, pool);
      assert.ok(Object.is(edited.points[12]!.x, radius));
      assert.equal(edited.points[12]!.y, bottom);
      assert.deepEqual(edited.hull, AutoMovieCorePhysicalHullFaces.build(edited.points));
    }
  });
});
