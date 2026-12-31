import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { closestTriangleDistanceSquaredOracle } from "../../test/engine/closestTriangleDistanceSquaredOracle";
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

/** The hull's distance from a place outside it, over every triangle of three of its vertices. */
function distance(vertices: readonly IAutoMovieVector3[], { x, y, z }: IAutoMovieVector3): number {
  const corners: number[][] = vertices.map((v): number[] => [v.x, v.y, v.z]);
  let least: number = Infinity;
  for (let i: number = 0; i < corners.length; ++i)
    for (let j: number = i + 1; j < corners.length; ++j)
      for (let k: number = j + 1; k < corners.length; ++k)
        least = Math.min(least, closestTriangleDistanceSquaredOracle([x, y, z], corners[i]!, corners[j]!, corners[k]!));
  return Math.sqrt(least);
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

  test("keeps the active simplex intact when a coordinate starts a nested solve", () => {
    const a: IAutoMovieVector3 = { x: 3, y: 0.5, z: 1 };
    const b: IAutoMovieVector3 = { x: 1, y: 0.5, z: 2 };
    const alone: number = solve(a, b);
    // The distance squared to the unit cube is 4(1-t)^2 + t^2.
    near(alone, 0.8);
    let reads: number = 0;
    let nested: number | undefined;
    const result: number = solve({
      ...a,
      get x(): number {
        if (++reads === 3)
          nested = solve({ x: -1, y: 0.5, z: 0.5 }, { x: 3, y: 0.5, z: 0.5 });
        return a.x;
      },
    }, b);
    assert.equal(nested, 0.375);
    assert.equal(result, alone);
    assert.equal(solve(a, b), alone);
  });

  test("retries a failed first vertex read without publishing a partial hull", () => {
    const cube = buildPhysicalHullFaces(
      [0, 1].flatMap((x: number) =>
        [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
      ),
    );
    const a: IAutoMovieVector3 = { x: 3, y: 0.5, z: 1 };
    const b: IAutoMovieVector3 = { x: 1, y: 0.5, z: 2 };
    let fail: boolean = true;
    const retry = prepareSolveHullSegment({
      ...cube,
      vertices: cube.vertices.map((v) => ({
        ...v,
        get x(): number {
          if (fail) throw new Error("interrupted vertex read");
          return v.x;
        },
      })),
    });
    assert.throws(() => retry(a, b), /interrupted vertex read/);
    fail = false;
    assert.equal(retry(a, b), solve(a, b));
  });

  test("a nested crossing sees the full hull during the first face read", () => {
    const cube = buildPhysicalHullFaces(
      [0, 1].flatMap((x: number) =>
        [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
      ),
    );
    const a: IAutoMovieVector3 = { x: -1, y: 0.5, z: 0.5 };
    const b: IAutoMovieVector3 = { x: 3, y: 0.5, z: 0.5 };
    let enter: boolean = true;
    let nested: number | undefined;
    const crossing: ReturnType<typeof prepareSolveHullSegment> = prepareSolveHullSegment({
      ...cube,
      faces: cube.faces.map((face) => ({
        ...face,
        get offset(): number {
          if (enter) {
            enter = false;
            nested = crossing(b, a);
          }
          return face.offset;
        },
      })),
    });
    assert.equal(crossing(a, b), solve(a, b));
    assert.equal(nested, solve(b, a));
    assert.equal(crossing(b, a), nested);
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
    const sphere = buildPhysicalHullFaces(fibonacciSphere(40, 1, 10));
    const solveSphere = prepareSolveHullSegment(sphere);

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
    // No place of the segment lies nearer to the hull than the one that is found.
    const along = (t: number): number => distance(sphere.vertices, { x: 12, y: 2 * t - 1, z: 0 });
    const found: number = along(sphereBase);
    for (let i: number = 0; i <= 20; ++i)
      assert.ok(along(i / 20) >= found - sphere.tolerance - 1e-12, `nearer at ${i / 20} than at ${sphereBase}`);
    // Every parameter names the one place of a segment without length, inside and outside.
    solveTracked({ x: 0.5, y: 0.5, z: 0.5 }, { x: 0.5, y: 0.5, z: 0.5 });
    solveTracked({ x: 5, y: 5, z: 5 }, { x: 5, y: 5, z: 5 });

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
