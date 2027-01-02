import type {
  IAutoMovieModelShapeRing,
  IAutoMovieModelShapeTube,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cosBinary64, hypotBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { projectRevolvedRay } from "./projectRevolvedRay";

describe("projectRevolvedRay", (): void => {
  test("returns analytic hit point and outward normal on a flared vessel ring at any azimuth", (): void => {
    const vessel: IAutoMovieModelShapeRing = {
      type: "ring",
      profile: [
        { x: 0, y: 0 },
        { x: 0.03, y: 0 },
        { x: 0.05, y: 0.1 },
        { x: 0.047, y: 0.1 },
        { x: 0.029, y: 0.01 },
        { x: 0, y: 0.01 },
      ],
    };
    const slopeNorm: number = hypotBinary64(1, 0.2);
    for (const degrees of [0, 9, 37, 90, 215]) {
      const rad: number = degrees * (Math.PI / 180);
      const c: number = cosBinary64(rad);
      const s: number = sinBinary64(rad);
      const hit = projectRevolvedRay(
        vessel,
        { x: 0, y: 0.05, z: 0 },
        { x: c, y: 0, z: s },
        true,
      );
      assert.ok(hit !== null && hit !== undefined);
      assert.ok(Math.abs(hit.point.x - 0.04 * c) <= 1e-12);
      assert.ok(Math.abs(hit.point.y - 0.05) <= 1e-12);
      assert.ok(Math.abs(hit.point.z - 0.04 * s) <= 1e-12);
      assert.ok(Math.abs(hit.normal.x - c / slopeNorm) <= 1e-12);
      assert.ok(Math.abs(hit.normal.y - -0.2 / slopeNorm) <= 1e-12);
      assert.ok(Math.abs(hit.normal.z - s / slopeNorm) <= 1e-12);
    }
  });

  test("falls back to faceted hulls when segments are explicitly stated", (): void => {
    const faceted: IAutoMovieModelShapeTube = {
      type: "tube",
      segments: 8,
      stations: [
        { y: 0, outer: 0.05 },
        { y: 0.1, outer: 0.05 },
      ],
    };
    assert.equal(
      projectRevolvedRay(faceted, { x: 0, y: 0.05, z: 0 }, { x: 1, y: 0, z: 0 }, true),
      undefined,
    );
  });

  test("rejects enter projections starting inside the solid and hits partial-arc caps", (): void => {
    const solid: IAutoMovieModelShapeTube = {
      type: "tube",
      stations: [
        { y: 0, outer: 0.1 },
        { y: 0.2, outer: 0.1 },
      ],
      arc: { from: 0, to: 90 },
    };
    assert.throws(
      (): void => {
        projectRevolvedRay(solid, { x: 0.05, y: 0.1, z: 0.05 }, { x: 1, y: 0, z: 0 }, false);
      },
      RangeError,
    );

    const capHit = projectRevolvedRay(
      solid,
      { x: 0.05, y: 0.1, z: -0.2 },
      { x: 0, y: 0, z: 1 },
      false,
    );
    assert.ok(capHit !== null && capHit !== undefined);
    const expectedPoint: IAutoMovieVector3 = { x: 0.05, y: 0.1, z: 0 };
    assert.ok(Math.abs(capHit.point.x - expectedPoint.x) <= 1e-12);
    assert.ok(Math.abs(capHit.point.y - expectedPoint.y) <= 1e-12);
    assert.ok(Math.abs(capHit.point.z - expectedPoint.z) <= 1e-12);
    assert.ok(Math.abs(capHit.normal.x) <= 1e-12);
    assert.ok(Math.abs(capHit.normal.y) <= 1e-12);
    assert.ok(Math.abs(capHit.normal.z + 1) <= 1e-12);
  });

  test("handles cylinders, cones, hollow tube bores, flat caps, misses, distant origins, and non-revolved shapes", (): void => {
    // Non-revolved shape returns undefined for caller fallback.
    assert.equal(
      projectRevolvedRay(
        { type: "box", width: 1, height: 1, depth: 1 },
        { x: -2, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        false,
      ),
      undefined,
    );

    // Cylinder: side enter, flat top cap enter (dy === 0), distant ray origin (1e7 m), and miss (null).
    const cyl = { type: "cylinder" as const, radius: 0.2, height: 0.4 };
    const sideEnter = projectRevolvedRay(cyl, { x: -1, y: 0.05, z: 0 }, { x: 1, y: 0, z: 0 }, false);
    assert.ok(sideEnter !== null && sideEnter !== undefined);
    assert.ok(Math.abs(sideEnter.point.x + 0.2) <= 1e-12);
    assert.ok(Math.abs(sideEnter.point.y - 0.05) <= 1e-12);
    assert.ok(Math.abs(sideEnter.normal.x + 1) <= 1e-12);

    const topEnter = projectRevolvedRay(cyl, { x: 0.05, y: 1, z: -0.05 }, { x: 0, y: -1, z: 0 }, false);
    assert.ok(topEnter !== null && topEnter !== undefined);
    assert.ok(Math.abs(topEnter.point.y - 0.2) <= 1e-12);
    assert.ok(Math.abs(topEnter.normal.y - 1) <= 1e-12);

    const distant = projectRevolvedRay(cyl, { x: -1e7, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, false);
    assert.ok(distant !== null && distant !== undefined);
    assert.ok(Math.abs(distant.point.x + 0.2) <= 1e-9);
    assert.ok(Math.abs(distant.normal.x + 1) <= 1e-12);

    assert.equal(
      projectRevolvedRay(cyl, { x: -1, y: 0.5, z: 0 }, { x: 1, y: 0, z: 0 }, false),
      null,
    );

    // Cone (apex at y = -0.5, base radius 0.5 at y = +0.5 -> half-angle 26.565 deg, r(0) = 0.25).
    const cone = { type: "cone" as const, radius: 0.5, height: 1.0 };
    const coneHit = projectRevolvedRay(cone, { x: -2, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, false);
    assert.ok(coneHit !== null && coneHit !== undefined);
    assert.ok(Math.abs(coneHit.point.x + 0.25) <= 1e-12);
    const invNorm: number = 1 / hypotBinary64(1, 0.5);
    assert.ok(Math.abs(coneHit.normal.x + invNorm) <= 1e-12);
    assert.ok(Math.abs(coneHit.normal.y + 0.5 * invNorm) <= 1e-12);

    // Hollow tube: ray from bore center hits inner wall on enter (normal points inward toward axis) and outer wall on exit.
    const hollow: IAutoMovieModelShapeTube = {
      type: "tube",
      stations: [
        { y: 0, inner: 0.05, outer: 0.1 },
        { y: 0.2, inner: 0.05, outer: 0.1 },
      ],
    };
    const innerEnter = projectRevolvedRay(hollow, { x: 0, y: 0.1, z: 0 }, { x: 1, y: 0, z: 0 }, false);
    assert.ok(innerEnter !== null && innerEnter !== undefined);
    assert.ok(Math.abs(innerEnter.point.x - 0.05) <= 1e-12);
    assert.ok(Math.abs(innerEnter.normal.x + 1) <= 1e-12);

    const outerExit = projectRevolvedRay(hollow, { x: 0, y: 0.1, z: 0 }, { x: 1, y: 0, z: 0 }, true);
    assert.ok(outerExit !== null && outerExit !== undefined);
    assert.ok(Math.abs(outerExit.point.x - 0.1) <= 1e-12);
    assert.ok(Math.abs(outerExit.normal.x - 1) <= 1e-12);
  });
});
