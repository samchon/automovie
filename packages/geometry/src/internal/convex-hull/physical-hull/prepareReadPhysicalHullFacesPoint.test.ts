import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { prepareReadPhysicalHullFacesPoint } from "./prepareReadPhysicalHullFacesPoint";

function fibonacciSphere(count: number, radius: number): IAutoMovieVector3[] {
  const golden: number = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i): IAutoMovieVector3 => {
    const y: number = 1 - (2 * (i + 0.5)) / count;
    const r: number = Math.sqrt(Math.max(0, 1 - y * y));
    const theta: number = golden * i;
    return {
      x: radius * Math.cos(theta) * r,
      y: radius * y,
      z: radius * Math.sin(theta) * r,
    };
  });
}

describe("prepareReadPhysicalHullFacesPoint", () => {
  const hull = buildPhysicalHullFaces(
    [0, 1].flatMap((x: number) =>
      [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
    ),
  );
  const near = (actual: number, expected: number) =>
    assert.ok(Math.abs(actual - expected) < 1e-12);

  test("reads a signed distance: negative inside, Euclidean outside", () => {
    const distance = prepareReadPhysicalHullFacesPoint(hull, false);
    near(distance({ x: 0.5, y: 0.5, z: 0.5 }), -0.5);
    near(distance({ x: 0.5, y: 0.5, z: 0.9 }), -0.1);
    near(distance({ x: 2, y: 0.5, z: 0.5 }), 1);
    // Beyond the edge x = y = 1 the nearest point is on that edge.
    near(distance({ x: 2, y: 2, z: 0.5 }), Math.SQRT2);
    near(distance({ x: 2, y: 2, z: 2 }), Math.sqrt(3));
  });

  test("reports the nearest surface point and the outward normal", () => {
    const read = prepareReadPhysicalHullFacesPoint(hull, true);
    const outside = read({ x: 3, y: 0.5, z: 0.25 });
    near(outside.distance, 2);
    near(outside.point.x, 1);
    near(outside.point.y, 0.5);
    near(outside.point.z, 0.25);
    near(outside.normal.x, 1);
    near(outside.normal.y, 0);
    near(outside.normal.z, 0);
    const inside = read({ x: 0.5, y: 0.5, z: 0.9 });
    near(inside.distance, -0.1);
    near(inside.point.z, 1);
    near(inside.normal.z, 1);
  });

  test("grows shared distance scratch past 64 faces, isolates large/small/NaN calls and matches scalar vs detailed bit-identically", () => {
    const largeHull = buildPhysicalHullFaces(fibonacciSphere(50, 1));
    assert.ok(largeHull.faces.length > 64, `expected >64 faces, got ${largeHull.faces.length}`);

    const largeScalar = prepareReadPhysicalHullFacesPoint(largeHull, false);
    const largeFull = prepareReadPhysicalHullFacesPoint(largeHull, true);
    const smallScalar = prepareReadPhysicalHullFacesPoint(hull, false);
    const smallFull = prepareReadPhysicalHullFacesPoint(hull, true);

    const probes: readonly IAutoMovieVector3[] = [
      { x: 0.5, y: 0.5, z: 0.5 },
      { x: 0.5, y: 0.5, z: 0.9 },
      { x: 2, y: 0.5, z: 0.5 },
      { x: 2, y: 2, z: 0.5 },
      { x: 2, y: 2, z: 2 },
      { x: -0, y: -0, z: -0 },
    ];
    const baselineSmall: number[] = probes.map((p) => smallScalar(p));
    const baselineLarge: number[] = probes.map((p) => largeScalar(p));

    // Grow sharedDistances on >64-face hull, then feed extreme and NaN queries.
    assert.ok(largeFull({ x: 0, y: 0, z: 0 }).distance < 0);
    assert.ok(largeFull({ x: 5, y: -3, z: 2 }).distance > 0);
    largeScalar({ x: Number.NaN, y: 1e100, z: -Infinity });
    smallFull({ x: Number.NaN, y: Number.NaN, z: Number.NaN });

    // Every subsequent query reproduces bit-exact baseline and scalar===detailed.distance.
    for (let i: number = 0; i < probes.length; ++i) {
      const p: IAutoMovieVector3 = probes[i]!;
      const sScalar: number = smallScalar(p);
      const sDetail: number = smallFull(p).distance;
      assert.ok(Object.is(sScalar, baselineSmall[i]), `small scalar mismatch at ${i}`);
      assert.ok(Object.is(sScalar, sDetail), `small scalar vs detail mismatch at ${i}`);

      const lScalar: number = largeScalar(p);
      const lDetail: number = largeFull(p).distance;
      assert.ok(Object.is(lScalar, baselineLarge[i]), `large scalar mismatch at ${i}`);
      assert.ok(Object.is(lScalar, lDetail), `large scalar vs detail mismatch at ${i}`);
    }

    // Empty hull refuses at read time.
    const emptyRead = prepareReadPhysicalHullFacesPoint(
      {
        faces: [],
        vertices: [],
        centre: { x: 0, y: 0, z: 0 },
        radius: 0,
        depth: 0,
        buried: 0,
        tolerance: 1e-9,
      },
      false,
    );
    assert.throws(() => emptyRead({ x: 0, y: 0, z: 0 }), /span a volume/);
  });

  test("handles far exterior points above 1e154 without squaring overflow skipping all faces", () => {
    const distance = prepareReadPhysicalHullFacesPoint(hull, false);
    const detailed = prepareReadPhysicalHullFacesPoint(hull, true);
    const far: number = 1e160;
    // Face projection at x = 1e160: exact distance is 1e160 - 1, normal +x.
    const dFace: number = distance({ x: far, y: 0.5, z: 0.5 });
    assert.ok(dFace > 0.99 * far && dFace < 1.01 * far, `expected ~1e160 face distance, got ${dFace}`);
    const rFace = detailed({ x: far, y: 0.5, z: 0.5 });
    assert.ok(rFace.distance > 0.99 * far && rFace.distance < 1.01 * far, `expected ~1e160 detail face distance, got ${rFace.distance}`);
    assert.ok(Math.abs(rFace.normal.x - 1) < 1e-12 && Math.abs(rFace.normal.y) < 1e-12 && Math.abs(rFace.normal.z) < 1e-12);
    // Edge/corner projection at (1e160, 1e160, 0.5): exact distance is sqrt(2) * (1e160 - 1).
    const dEdge: number = distance({ x: far, y: far, z: 0.5 });
    assert.ok(Math.abs(dEdge / far - Math.SQRT2) < 1e-12, `expected sqrt(2)*1e160 edge distance, got ${dEdge}`);
    const rEdge = detailed({ x: far, y: far, z: 0.5 });
    assert.ok(Math.abs(rEdge.distance / far - Math.SQRT2) < 1e-12, `expected sqrt(2)*1e160 detail edge distance, got ${rEdge.distance}`);
    assert.ok(Math.abs(rEdge.normal.x - Math.SQRT1_2) < 1e-12 && Math.abs(rEdge.normal.y - Math.SQRT1_2) < 1e-12);
  });
});
