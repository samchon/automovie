import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { tessellate } from "../primitive-meshing/tessellate";
import { roundCounts } from "../primitive-meshing/roundCounts";
import { primitiveForm } from "./primitiveForm";
import { roundPrimitiveHull } from "./roundPrimitiveHull";

function referenceHull(
  shape:
    | { readonly type: "cylinder"; readonly radius: number; readonly height: number }
    | { readonly type: "cone"; readonly radius: number; readonly height: number },
): IAutoMoviePhysicalHullFaces.IHull {
  const positions: number[] = tessellate(shape).positions;
  const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    positions.length / 3,
  );
  for (let j: number = 0; j < points.length; ++j) {
    const i: number = 3 * j;
    points[j] = { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! };
  }
  return buildPhysicalHullFaces(points);
}

describe("roundPrimitiveHull", () => {
  test("matches tessellated cylinder hull faces, volume, and edge counts", () => {
    const shape = { type: "cylinder" as const, radius: 0.35, height: 1.2 };
    const { sides } = roundCounts(shape);
    const hull = roundPrimitiveHull("cylinder", shape.radius, shape.height, sides);
    const ref = referenceHull(shape);
    assert.equal(hull.faces.length, sides + 2);
    assert.equal(hull.faces.length, ref.faces.length);
    assert.equal(hull.vertices.length, 2 * sides);
    assert.equal(hull.edges?.length, 3 * sides);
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
      for (const v of hull.vertices) {
        const d: number =
          face.normal.x * v.x + face.normal.y * v.y + face.normal.z * v.z - face.offset;
        assert.ok(d <= hull.tolerance);
      }
    }
    const mass = solidHullMass(hull);
    const refMass = solidHullMass(ref);
    assert.ok(mass !== null && refMass !== null);
    assert.ok(Math.abs(mass.volume - refMass.volume) < 1e-12);
  });

  test("matches tessellated cone hull with base at +height/2 and apex at -height/2", () => {
    const shape = { type: "cone" as const, radius: 0.5, height: 1.6 };
    const { sides } = roundCounts(shape);
    const hull = roundPrimitiveHull("cone", shape.radius, shape.height, sides);
    const ref = referenceHull(shape);
    assert.equal(hull.faces.length, sides + 1);
    assert.equal(hull.faces.length, ref.faces.length);
    assert.equal(hull.vertices.length, sides + 1);
    assert.equal(hull.edges?.length, 2 * sides);
    assert.ok(Math.abs(hull.centre.y - ref.centre.y) < 1e-12);
    assert.ok(Math.abs(hull.radius - ref.radius) < 1e-12);
    assert.ok(Math.abs(hull.depth - ref.depth) < 1e-12);
    const mass = solidHullMass(hull);
    const refMass = solidHullMass(ref);
    assert.ok(mass !== null && refMass !== null);
    assert.ok(Math.abs(mass.volume - refMass.volume) < 1e-12);
    assert.ok(Math.abs(mass.centerOfMass.y - refMass.centerOfMass.y) < 1e-12);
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
