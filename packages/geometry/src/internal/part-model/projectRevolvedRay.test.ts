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
});
