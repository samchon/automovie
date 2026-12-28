import type * as AutoMovieGeometrySpatialSearchOperations from "../../operations/AutoMovieGeometrySpatialSearchOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMeshRayCaster } from "@automovie/interface";

import { castRayHierarchy } from "./castRayHierarchy";

type IRayHierarchy = AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;

// One leaf holding the unit right triangle at z = 0 twice; traversal visits
// ordinal 1 before ordinal 0.
const TWIN: IRayHierarchy = {
  box: Float64Array.from([0, 0, 0, 1, 1, 0]),
  leftChild: Int32Array.from([-1]),
  rightChild: Int32Array.from([-1]),
  first: Int32Array.from([0]),
  span: Int32Array.from([2]),
  order: Int32Array.from([1, 0]),
  corner: Float64Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0]),
};
const EMPTY: IRayHierarchy = {
  box: new Float64Array(0),
  leftChild: new Int32Array(0),
  rightChild: new Int32Array(0),
  first: new Int32Array(0),
  span: new Int32Array(0),
  order: new Int32Array(0),
  corner: new Float64Array(0),
};

describe("castRayHierarchy", (): void => {
  test("box and triangle tests consume one snapshot of the six ray coordinates", (): void => {
    const ray: IAutoMovieMeshRayCaster = castRayHierarchy(TWIN);
    let reads: number = 0;
    function counted(coordinates: number[]): number[] {
      return new Proxy(coordinates, {
        get(target: number[], key: string | symbol, receiver: unknown): unknown {
          if (key === "0" || key === "1" || key === "2") ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
    }
    const origin: number[] = counted([0.25, 0.25, 2]);
    const direction: number[] = counted([0, 0, -2]);
    assert.equal(ray.nearest(origin, direction, 2), 2);
    assert.equal(reads, 6);
    direction[2] = 2;
    assert.equal(ray.blocked(origin, direction, 2), false);
    assert.equal(reads, 12);
  });

  test("hits a triangle of any size", (): void => {
    for (const size of [1e-30, 1e-10, 1, 1e10]) {
      const ray: IAutoMovieMeshRayCaster = castRayHierarchy({
        ...TWIN,
        box: TWIN.box.map((value) => value * size),
        corner: TWIN.corner.map((value) => value * size),
      });
      assert.equal(ray.nearest([0.25 * size, 0.25 * size, 2], [0, 0, -1], Infinity), 2);
      assert.equal(ray.nearest([0.75 * size, 0.75 * size, 2], [0, 0, -1], Infinity), null);
    }
  });

  test("reports the travel and the lowest tied ordinal", (): void => {
    const ray: IAutoMovieMeshRayCaster = castRayHierarchy(TWIN);
    assert.deepEqual(ray.nearestHit([0.25, 0.25, 2], [0, 0, -1], Infinity), {
      distance: 2,
      triangle: 0,
    });
    assert.equal(ray.nearest([0.25, 0.25, 2], [0, 0, -4], Infinity), 2);
    assert.equal(ray.blocked([0.25, 0.25, 2], [0, 0, -1], 2), true);
  });

  test("honours exclusions, the closed travel interval and misses", (): void => {
    const ray: IAutoMovieMeshRayCaster = castRayHierarchy(TWIN);
    assert.deepEqual(
      ray.nearestHit([0.25, 0.25, 2], [0, 0, -1], Infinity, 0, {
        excludedTriangles: new Set([0]),
      }),
      { distance: 2, triangle: 1 },
    );
    assert.equal(ray.blocked([0.25, 0.25, 2], [0, 0, -1], 1.5), false);
    assert.equal(ray.nearest([0.25, 0.25, 2], [0, 0, -1], 3, 2.5), null);
    assert.equal(ray.nearest([0.9, 0.9, 2], [0, 0, -1], Infinity), null);
  });

  test("an empty hierarchy misses every admitted ray", (): void => {
    const ray: IAutoMovieMeshRayCaster = castRayHierarchy(EMPTY);
    assert.equal(ray.nearestHit([0, 0, 1], [0, 0, -1], Infinity), null);
    assert.equal(ray.blocked([0, 0, 1], [0, 0, -1], Infinity), false);
  });

  test("refuses malformed rays and foreign exclusions", (): void => {
    const ray: IAutoMovieMeshRayCaster = castRayHierarchy(TWIN);
    assert.throws((): unknown => ray.nearest([0, 0, 1], [0, 0, 0], 1), /nonzero direction/);
    assert.throws((): unknown => ray.nearest([0, 0], [0, 0, -1], 1), /three-coordinate origin/);
    assert.throws((): unknown => ray.nearest([0, 0, 1], [0, 0, -1], 1, 2), /minimum <= maximum/);
    assert.throws(
      (): unknown =>
        ray.nearest([0, 0, 1], [0, 0, -1], 1, 0, { excludedTriangles: new Set([2]) }),
      /original triangles/,
    );
  });

  test("fast nonparallel blocked matches nearestDetailed across signs, grazing, and exclusions, does 1 root test + 0 probes on miss, and stops on first admissible hit", (): void => {
    // Two separated triangles in one leaf (ordinals 0 and 1) plus a second leaf (ordinal 2).
    const twoLeaf: IRayHierarchy = {
      box: Float64Array.from([
        0, 0, 0, 3, 1, 1,
        0, 0, 0, 1, 1, 0,
        2, 0, 1, 3, 1, 1,
      ]),
      leftChild: Int32Array.from([1, -1, -1]),
      rightChild: Int32Array.from([2, -1, -1]),
      first: Int32Array.from([0, 0, 2]),
      span: Int32Array.from([0, 2, 1]),
      order: Int32Array.from([0, 1, 2]),
      corner: Float64Array.from([
        // Tri 0 & Tri 1 overlapping at z = 0
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        // Tri 2 at z = 1
        2, 0, 1, 3, 0, 1, 2, 1, 1,
      ]),
    };
    const ray = castRayHierarchy(twoLeaf);

    // Parity across all sign octants, parallel/zero components, grazing edge/vertex, and exclusions.
    const cases: readonly (readonly [readonly [number, number, number], readonly [number, number, number], number, Set<number> | undefined])[] = [
      [[0.1, 0.1, 1], [0.2, 0.1, -1], 5, undefined],
      [[0.4, 0.4, -1], [-0.15, -0.15, 1], 5, undefined],
      [[0.5, 0.5, 1], [-0.25, -0.25, -1], 5, undefined], // grazing hypotenuse
      [[0.2, 0.2, 1], [0, 0, -1], 5, undefined], // parallel axes
      [[0.1, 0.1, 1], [0.2, 0.1, -1], 5, new Set([0])],
      [[0.1, 0.1, 1], [0.2, 0.1, -1], 5, new Set([0, 1])],
      [[2.1, 0.1, 3], [0.05, 0.05, -1], 5, undefined],
    ];
    for (const [origin, dir, max, excludedTriangles] of cases) {
      const opts = excludedTriangles ? { excludedTriangles } : undefined;
      const detailed = ray.nearestDetailed(origin, dir, max, 0, opts);
      assert.equal(ray.blocked(origin, dir, max, 0, opts), detailed !== null);
    }

    // Count box reads and triangle corner probes via Proxy.
    let boxReads: number = 0;
    let cornerProbes: number = 0;
    const tracked = castRayHierarchy({
      ...twoLeaf,
      box: new Proxy(twoLeaf.box, {
        get(target: Float64Array, prop: string | symbol, receiver: unknown): unknown {
          if (typeof prop === "string" && Number.isInteger(Number(prop))) ++boxReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
      corner: new Proxy(twoLeaf.corner, {
        get(target: Float64Array, prop: string | symbol, receiver: unknown): unknown {
          if (typeof prop === "string" && Number.isInteger(Number(prop))) ++cornerProbes;
          return Reflect.get(target, prop, receiver);
        },
      }),
    });

    // 1. Root miss -> 1 root box test (6 box scalar reads) + 0 primitive probes.
    assert.equal(tracked.blocked([-5, -5, 5], [-1, -1, 1], 10), false);
    assert.equal(boxReads, 6);
    assert.equal(cornerProbes, 0);

    // 2. First-admissible-hit stop: hits tri 0 immediately and never probes tri 1 or tri 2.
    cornerProbes = 0;
    assert.equal(tracked.blocked([0.1, 0.1, 1], [0.1, 0.1, -1], 5), true);
    // One triangle reads 9 corner coordinates (3 z + 3 x + 3 y).
    assert.equal(cornerProbes, 9);
  });

  test("scales non-unit ray directions without BigInt.prototype.toString allocations", (): void => {
    const ray: IAutoMovieMeshRayCaster = castRayHierarchy(TWIN);
    const origToString = BigInt.prototype.toString;
    let toStringCalls: number = 0;
    BigInt.prototype.toString = function (radix?: number): string {
      ++toStringCalls;
      return origToString.call(this, radix);
    };
    try {
      assert.equal(ray.nearest([0.25, 0.25, 2], [0, 0, -4], Infinity), 2);
      assert.equal(ray.nearest([0.25, 0.25, 2], [0, 0, -0.05], Infinity), 2);
      assert.equal(ray.nearest([0.25, 0.25, 2], [0, 0, -1e-310], Infinity), 2);
      assert.equal(ray.nearest([0.25, 0.25, 2], [0, 0, -1e200], Infinity), 2);
    } finally {
      BigInt.prototype.toString = origToString;
    }
    assert.equal(toStringCalls, 0);
  });
});
