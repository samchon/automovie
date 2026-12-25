import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { weldDistance } from "../mesh-topology/weldDistance";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { roundCounts } from "../primitive-meshing/roundCounts";
import { tessellate } from "../primitive-meshing/tessellate";
import { primitiveForm } from "./primitiveForm";
import { roundPrimitiveHull } from "./roundPrimitiveHull";

type RoundShape =
  | { readonly type: "cylinder"; readonly radius: number; readonly height: number }
  | { readonly type: "cone"; readonly radius: number; readonly height: number };

function rawTessellatedPoints(shape: RoundShape): IAutoMovieVector3[] {
  const positions: number[] = tessellate(shape).positions;
  const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    positions.length / 3,
  );
  for (let j: number = 0; j < points.length; ++j) {
    const i: number = 3 * j;
    points[j] = { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! };
  }
  return points;
}

/**
 * Weld rendering-mesh duplicates (cap rings, repeated cone apexes, and the
 * `2*pi` seam copy) within `weldDistance` so `summarizePhysicalHullFaces`
 * averages each unique geometric corner once.
 */
function referenceHull(shape: RoundShape): IAutoMoviePhysicalHullFaces.IHull {
  const raw: IAutoMovieVector3[] = rawTessellatedPoints(shape);
  const tol: number = weldDistance(Math.max(shape.radius, shape.height / 2));
  const tolSq: number = tol * tol;
  const unique: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < raw.length; ++i) {
    const p: IAutoMovieVector3 = raw[i]!;
    let duplicate: boolean = false;
    for (let k: number = 0; k < unique.length; ++k) {
      const q: IAutoMovieVector3 = unique[k]!;
      const dx: number = p.x - q.x;
      const dy: number = p.y - q.y;
      const dz: number = p.z - q.z;
      if (dx * dx + dy * dy + dz * dz <= tolSq) {
        duplicate = true;
        break;
      }
    }
    if (!duplicate) unique.push(p);
  }
  return buildPhysicalHullFaces(unique);
}

describe("roundPrimitiveHull", () => {
  test("matches tessellated cylinder hull faces, volume, and edge counts", () => {
    const shape = { type: "cylinder" as const, radius: 0.35, height: 1.2 };
    const { sides } = roundCounts(shape);
    const hull = roundPrimitiveHull("cylinder", shape.radius, shape.height, sides);
    const ref = referenceHull(shape);
    const rawPoints = rawTessellatedPoints(shape);
    const rawRef = buildPhysicalHullFaces(rawPoints);
    assert.equal(hull.faces.length, sides + 2);
    assert.equal(hull.faces.length, ref.faces.length);
    assert.equal(hull.faces.length, rawRef.faces.length);
    assert.equal(hull.vertices.length, 2 * sides);
    assert.equal(hull.vertices.length, ref.vertices.length);
    assert.equal(hull.edges?.length, 3 * sides);
    assert.equal(hull.edges?.length, ref.edges?.length);
    assert.ok(Math.abs(hull.centre.x - ref.centre.x) < 1e-12);
    assert.ok(Math.abs(hull.centre.y - ref.centre.y) < 1e-12);
    assert.ok(Math.abs(hull.centre.z - ref.centre.z) < 1e-12);
    assert.ok(Math.abs(hull.radius - ref.radius) < 1e-12);
    assert.ok(Math.abs(hull.depth - ref.depth) < 1e-12);
    assert.equal(hull.buried, 0);
    for (const face of hull.faces) {
      const len: number = Math.sqrt(
        face.normal.x ** 2 + face.normal.y ** 2 + face.normal.z ** 2,
      );
      assert.ok(Math.abs(len - 1) < 1e-12);
      for (const v of face.loop) {
        const d: number =
          face.normal.x * v.x + face.normal.y * v.y + face.normal.z * v.z - face.offset;
        assert.ok(Math.abs(d) < 1e-12);
      }
      for (const v of rawPoints) {
        const d: number =
          face.normal.x * v.x + face.normal.y * v.y + face.normal.z * v.z - face.offset;
        assert.ok(d <= hull.tolerance);
      }
    }
    const mass = solidHullMass(hull);
    const refMass = solidHullMass(ref);
    const rawMass = solidHullMass(rawRef);
    assert.ok(mass !== null && refMass !== null && rawMass !== null);
    assert.ok(Math.abs(mass.volume - refMass.volume) < 1e-12);
    assert.ok(Math.abs(mass.volume - rawMass.volume) < 1e-12);
  });

  test("matches tessellated cone hull with base at +height/2 and apex at -height/2", () => {
    const shape = { type: "cone" as const, radius: 0.5, height: 1.6 };
    const { sides } = roundCounts(shape);
    const hull = roundPrimitiveHull("cone", shape.radius, shape.height, sides);
    const ref = referenceHull(shape);
    const rawPoints = rawTessellatedPoints(shape);
    const rawRef = buildPhysicalHullFaces(rawPoints);
    assert.equal(hull.faces.length, sides + 1);
    assert.equal(hull.faces.length, ref.faces.length);
    assert.equal(hull.faces.length, rawRef.faces.length);
    assert.equal(hull.vertices.length, sides + 1);
    assert.equal(hull.vertices.length, ref.vertices.length);
    assert.equal(hull.edges?.length, 2 * sides);
    assert.equal(hull.edges?.length, ref.edges?.length);
    assert.ok(Math.abs(hull.centre.x - ref.centre.x) < 1e-12);
    assert.ok(Math.abs(hull.centre.y - ref.centre.y) < 1e-12);
    assert.ok(Math.abs(hull.centre.z - ref.centre.z) < 1e-12);
    assert.ok(Math.abs(hull.radius - ref.radius) < 1e-12);
    assert.ok(Math.abs(hull.depth - ref.depth) < 1e-12);
    for (const face of hull.faces) {
      for (const v of rawPoints) {
        const d: number =
          face.normal.x * v.x + face.normal.y * v.y + face.normal.z * v.z - face.offset;
        assert.ok(d <= hull.tolerance);
      }
    }
    const mass = solidHullMass(hull);
    const refMass = solidHullMass(ref);
    const rawMass = solidHullMass(rawRef);
    assert.ok(mass !== null && refMass !== null && rawMass !== null);
    assert.ok(Math.abs(mass.volume - refMass.volume) < 1e-12);
    assert.ok(Math.abs(mass.volume - rawMass.volume) < 1e-12);
    assert.ok(Math.abs(mass.centerOfMass.y - refMass.centerOfMass.y) < 1e-12);
    assert.ok(Math.abs(mass.centerOfMass.y - rawMass.centerOfMass.y) < 1e-12);
  });

  test("rejects unrepresentable subnormal half-height on cylinders and cones", () => {
    assert.throws(
      () => roundPrimitiveHull("cylinder", 1, Number.MIN_VALUE, 12),
      RangeError,
    );
    assert.throws(
      () => roundPrimitiveHull("cone", 1, Number.MIN_VALUE, 12),
      RangeError,
    );
    assert.throws(
      () =>
        primitiveForm({
          type: "cylinder",
          radius: 1e153,
          height: Number.MIN_VALUE,
        }),
      RangeError,
    );
    assert.throws(
      () =>
        primitiveForm({
          type: "cone",
          radius: 1e153,
          height: Number.MIN_VALUE,
        }),
      RangeError,
    );
  });
});
