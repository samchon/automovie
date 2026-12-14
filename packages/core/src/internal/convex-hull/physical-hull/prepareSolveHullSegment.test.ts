import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { prepareSolveHullSegment } from "./prepareSolveHullSegment";

function fibonacciSphere(count: number, radius: number, shiftX: number): IAutoMovieVector3[] {
  const golden: number = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i): IAutoMovieVector3 => {
    const y: number = 1 - (2 * (i + 0.5)) / count;
    const r: number = Math.sqrt(Math.max(0, 1 - y * y));
    const theta: number = golden * i;
    return {
      x: shiftX + radius * Math.cos(theta) * r,
      y: radius * y,
      z: radius * Math.sin(theta) * r,
    };
  });
}

describe("prepareSolveHullSegment", () => {
  const solve = prepareSolveHullSegment(
    buildPhysicalHullFaces(
      [0, 1].flatMap((x: number) =>
        [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
      ),
    ),
  );
  const near = (actual: number, expected: number) =>
    assert.ok(Math.abs(actual - expected) < 1e-9);

  test("finds the deepest parameter of a crossing segment", () => {
    // Through the centre from x = -1 to x = 3: deepest at x = 1/2.
    near(solve({ x: -1, y: 0.5, z: 0.5 }, { x: 3, y: 0.5, z: 0.5 }), 0.375);
  });

  test("finds the nearest parameter of a segment apart", () => {
    // (3 - 2t, 1/2, 1 + 2t) lies sqrt((2 - 2t)^2 + (2t)^2) from the edge
    // x = z = 1, least at t = 1/2.
    near(solve({ x: 3, y: 0.5, z: 1 }, { x: 1, y: 0.5, z: 3 }), 0.5);
  });

  test("keeps an endpoint when the segment only moves away", () => {
    near(solve({ x: 2, y: 0.5, z: 3 }, { x: 3, y: 0.5, z: 3 }), 0);
    near(solve({ x: 3, y: 0.5, z: 3 }, { x: 2, y: 0.5, z: 3 }), 1);
  });

  test("packs vertex coordinates lazily once and isolates SHARED_WORK across interleaved hulls, degenerate segments and NaN", () => {
    const cube = buildPhysicalHullFaces(
      [0, 1].flatMap((x: number) =>
        [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
      ),
    );
    let vertexReads: number = 0;
    const trackedCube = {
      ...cube,
      vertices: cube.vertices.map((v) => ({
        get x(): number {
          vertexReads++;
          return v.x;
        },
        y: v.y,
        z: v.z,
      })),
    };
    const solveTracked = prepareSolveHullSegment(trackedCube);
    const solveSphere = prepareSolveHullSegment(
      buildPhysicalHullFaces(fibonacciSphere(40, 1, 10)),
    );

    // Lazy vertex packing: zero reads before first query.
    assert.equal(vertexReads, 0);
    const baseCross: number = solveTracked(
      { x: -1, y: 0.5, z: 0.5 },
      { x: 3, y: 0.5, z: 0.5 },
    );
    const baseApart: number = solveTracked(
      { x: 3, y: 0.5, z: 1 },
      { x: 1, y: 0.5, z: 3 },
    );
    assert.equal(vertexReads, cube.vertices.length);

    // Interleave large hull, degenerate point segments, extreme scales and NaN.
    const sphereBase: number = solveSphere(
      { x: 12, y: -1, z: 0 },
      { x: 12, y: 1, z: 0 },
    );
    assert.ok(sphereBase > 0.3 && sphereBase < 0.7, `sphereBase=${sphereBase}`);
    // Degenerate zero-length segments (inside and outside).
    const insidePoint: number = solveTracked(
      { x: 0.5, y: 0.5, z: 0.5 },
      { x: 0.5, y: 0.5, z: 0.5 },
    );
    assert.ok(insidePoint >= 0 && insidePoint <= 1);
    const outsidePoint: number = solveTracked(
      { x: 5, y: 5, z: 5 },
      { x: 5, y: 5, z: 5 },
    );
    assert.ok(outsidePoint >= 0 && outsidePoint <= 1);

    // Extreme and NaN calls must not corrupt SHARED_WORK for later solves.
    solveSphere({ x: 1e6, y: -1e6, z: 1e6 }, { x: -1e6, y: 1e6, z: -1e6 });
    solveTracked({ x: Number.NaN, y: 0, z: 0 }, { x: 1, y: Number.NaN, z: 0 });

    assert.ok(
      Object.is(
        solveTracked({ x: -1, y: 0.5, z: 0.5 }, { x: 3, y: 0.5, z: 0.5 }),
        baseCross,
      ),
    );
    assert.ok(
      Object.is(
        solveTracked({ x: 3, y: 0.5, z: 1 }, { x: 1, y: 0.5, z: 3 }),
        baseApart,
      ),
    );
    assert.ok(
      Object.is(
        solveSphere({ x: 12, y: -1, z: 0 }, { x: 12, y: 1, z: 0 }),
        sphereBase,
      ),
    );
    assert.equal(vertexReads, cube.vertices.length);
  });
});
